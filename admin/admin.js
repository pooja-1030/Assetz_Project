import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Supabase Configuration
const supabaseUrl = 'https://tolegqlcwgwcjntiparg.supabase.co';
const supabaseKey = 'sb_publishable_T28ZM8grWMKahrYI_szuEA_fzYMOQIj';
const supabase = createClient(supabaseUrl, supabaseKey);

// DOM Elements
const loginForm = document.getElementById('loginForm');
const errorMsg = document.getElementById('errorMsg');
const loadingOverlay = document.getElementById('loadingOverlay');
const logoutBtn = document.getElementById('logoutBtn');
const sectionTitle = document.getElementById('sectionTitle');
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.content-section');

// ── AUTHENTICATION ──

async function checkSession() {
    const { data: { session } } = await supabase.auth.getSession();

    const isLoginPage = window.location.pathname.includes('index.html') || window.location.pathname.endsWith('/admin/');
    const isDashboardPage = window.location.pathname.includes('dashboard.html');

    if (session) {
        if (isLoginPage) {
            window.location.href = 'dashboard.html';
        }
        if (isDashboardPage) {
            document.getElementById('adminEmail').textContent = session.user.email;
            if (loadingOverlay) loadingOverlay.style.display = 'none';
            initDashboard();
        }
    } else {
        if (isDashboardPage) {
            window.location.href = 'index.html';
        }
        if (loadingOverlay) loadingOverlay.style.display = 'none';
    }
}

if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            errorMsg.style.display = 'block';
        } else {
            window.location.href = 'dashboard.html';
        }
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.href = 'index.html';
    });
}

// ── DASHBOARD LOGIC ──

function initDashboard() {
    fetchEnquiries();
    fetchSiteContent();
    fetchPricing();
    setupNavigation();
}

async function fetchSiteContent() {
    const { data, error } = await supabase.from('site_content').select('*');
    if (error) return;

    const form = document.getElementById('contentForm');
    data.forEach(item => {
        const input = form.querySelector(`[data-key="${item.key}"]`);
        if (input) input.value = item.value;
    });
}

document.getElementById('saveContent')?.addEventListener('click', async () => {
    const inputs = document.querySelectorAll('#contentForm [data-key]');
    const updates = Array.from(inputs).map(input => ({
        key: input.getAttribute('data-key'),
        value: input.value,
        section: input.name // Simple mapping
    }));

    for (const update of updates) {
        await supabase.from('site_content').upsert(update, { onConflict: 'key' });
    }
    alert('Content updated successfully!');
});

async function fetchPricing() {
    const { data, error } = await supabase.from('pricing_configs').select('*').order('created_at', { ascending: true });
    if (error) return;

    renderPricing(data);
}

function renderPricing(configs) {
    const list = document.getElementById('pricingList');
    if (!list) return;

    list.innerHTML = configs.map(c => `
        <tr>
            <td>${c.type}</td>
            <td>${c.sqft}</td>
            <td>${c.price}</td>
            <td>${c.is_featured ? '⭐' : ''}</td>
            <td>
                <button class="btn--sm delete-pricing" data-id="${c.id}" style="background: #ef4444; color: #fff;">Delete</button>
            </td>
        </tr>
    `).join('');

    list.querySelectorAll('.delete-pricing').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-id');
            if (confirm('Delete this configuration?')) {
                await supabase.from('pricing_configs').delete().eq('id', id);
                fetchPricing();
            }
        });
    });
}

document.getElementById('addPricing')?.addEventListener('click', async () => {
    const type = prompt('Enter Unit Type (e.g. 3 BHK Luxury)');
    const sqft = prompt('Enter Area (e.g. 1650 - 1850 Sq.Ft)');
    const price = prompt('Enter Price (e.g. ₹2.80 Cr*)');
    const featured = confirm('Mark as Featured?');

    if (type && sqft && price) {
        await supabase.from('pricing_configs').insert([{ type, sqft, price, is_featured: featured }]);
        fetchPricing();
    }
});

async function fetchEnquiries() {
    const { data, error } = await supabase
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching enquiries:', error);
        return;
    }

    renderEnquiries(data);
    updateStats(data);
}

function renderEnquiries(enquiries) {
    const recentList = document.getElementById('recentEnquiriesList');
    const fullList = document.getElementById('fullEnquiriesList');

    if (recentList) {
        recentList.innerHTML = enquiries.slice(0, 5).map(e => `
            <tr>
                <td>${new Date(e.created_at).toLocaleDateString()}</td>
                <td>${e.name}</td>
                <td>${e.email}</td>
                <td>${e.source || 'General'}</td>
            </tr>
        `).join('');
    }

    if (fullList) {
        fullList.innerHTML = enquiries.map(e => `
            <tr>
                <td>${new Date(e.created_at).toLocaleDateString()}</td>
                <td>${e.name}</td>
                <td>${e.phone}</td>
                <td>${e.email}</td>
                <td>${e.interest}</td>
                <td>${e.source || 'General'}</td>
                <td>
                    <button class="btn--sm delete-btn" data-id="${e.id}" style="background: #ef4444; color: #fff;">Delete</button>
                </td>
            </tr>
        `).join('');

        // Handle deletions
        fullList.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                if (confirm('Are you sure you want to delete this enquiry?')) {
                    const { error } = await supabase.from('enquiries').delete().eq('id', id);
                    if (!error) fetchEnquiries();
                }
            });
        });
    }
}

function updateStats(enquiries) {
    const totalEl = document.getElementById('totalEnquiries');
    const newEl = document.getElementById('newEnquiries');

    if (totalEl) totalEl.textContent = enquiries.length;

    if (newEl) {
        const today = new Date().toDateString();
        const count = enquiries.filter(e => new Date(e.created_at).toDateString() === today).length;
        newEl.textContent = count;
    }
}

// ── NAVIGATION ──

function setupNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const sectionId = item.getAttribute('data-section');
            if (!sectionId) return;

            // Update UI
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            sections.forEach(s => s.classList.remove('active'));
            const targetSection = document.getElementById(`${sectionId}Section`);
            if (targetSection) targetSection.classList.add('active');

            sectionTitle.textContent = item.textContent;
        });
    });
}

// Global search
const enquirySearch = document.getElementById('enquirySearch');
if (enquirySearch) {
    enquirySearch.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#fullEnquiriesList tr');
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(term) ? '' : 'none';
        });
    });
}

// CSV Export
const exportBtn = document.getElementById('exportCsv');
if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
        const { data } = await supabase.from('enquiries').select('*');
        if (!data) return;

        const headers = ['Date', 'Name', 'Phone', 'Email', 'Interest', 'Source'];
        const rows = data.map(e => [
            new Date(e.created_at).toLocaleString(),
            e.name,
            e.phone,
            e.email,
            e.interest,
            e.source
        ]);

        let csvContent = "data:text/csv;charset=utf-8,"
            + headers.join(",") + "\n"
            + rows.map(r => r.join(",")).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "enquiries_export.csv");
        document.body.appendChild(link);
        link.click();
    });
}

// Run session check on load
checkSession();
