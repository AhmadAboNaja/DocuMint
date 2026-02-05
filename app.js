document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide icons
    lucide.createIcons();

    // Set PDF.js worker
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    // App State
    const state = {
        currentFile: null,
        sections: [], // { type: 'header' | 'paragraph', content: string }
        language: 'en',
        history: [],
        sheetsUrl: localStorage.getItem('google_sheets_url') || ''
    };

    // DOM Elements
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const screens = {
        upload: document.getElementById('screen-upload'),
        editor: document.getElementById('screen-editor'),
        history: document.getElementById('screen-history')
    };
    const navItems = document.querySelectorAll('.nav-item');
    const langToggle = document.getElementById('lang-toggle');
    const docContent = document.getElementById('document-content');
    const parserLoader = document.getElementById('parser-loader');
    const docNameDisplay = document.getElementById('current-document-name');
    const saveButton = document.getElementById('save-button');
    const exportButton = document.getElementById('export-button');

    // Navigation Logic
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const screenId = item.getAttribute('data-tab');
            showScreen(screenId);
            navItems.forEach(ni => ni.classList.remove('active'));
            item.classList.add('active');

            if (screenId === 'history') {
                fetchHistory();
            }
        });
    });

    async function fetchHistory() {
        if (!state.sheetsUrl) return;
        const historyList = document.getElementById('history-list');
        historyList.innerHTML = '<div class="text-center py-10"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div></div>';

        try {
            const response = await fetch(state.sheetsUrl);
            const result = await response.json();

            if (result.data && result.data.length > 0) {
                historyList.innerHTML = '';
                result.data.reverse().forEach(item => {
                    const div = document.createElement('div');
                    div.className = 'history-item group hover:shadow-lg transition-all duration-300';

                    const date = new Date(item.Timestamp).toLocaleDateString();
                    div.innerHTML = `
                        <div class="flex items-center gap-5">
                            <div class="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                                <i data-lucide="file-check" class="w-6 h-6"></i>
                            </div>
                            <div>
                                <h4 class="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">${item.Filename}</h4>
                                <div class="flex items-center gap-2 mt-0.5">
                                   <span class="text-xs font-medium text-slate-400">${date}</span>
                                   <span class="w-1 h-1 rounded-full bg-slate-200"></span>
                                   <span class="text-[10px] font-bold text-indigo-400 uppercase tracking-tighter">Synced</span>
                                </div>
                            </div>
                        </div>
                        <button class="btn btn-secondary text-xs view-history-btn px-4 py-2" data-content='${item['Content (JSON)']}'>
                            Restore
                        </button>
                    `;
                    historyList.appendChild(div);
                });
                lucide.createIcons();

                // Add event listeners to view buttons
                document.querySelectorAll('.view-history-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const content = JSON.parse(btn.getAttribute('data-content'));
                        state.sections = content;
                        renderEditor();
                        showScreen('editor');
                        navItems.forEach(ni => ni.classList.remove('active'));
                        document.querySelector('[data-tab="editor"]').classList.add('active');
                        showToast('Restored content from history');
                    });
                });
            } else {
                historyList.innerHTML = '<div class="bg-white p-6 rounded-xl border border-gray-200 text-center text-gray-500">No history found.</div>';
            }
        } catch (error) {
            historyList.innerHTML = '<div class="text-red-500 text-center">Failed to load history. Verify Web App URL.</div>';
        }
    }

    const refreshHistoryBtn = document.getElementById('refresh-history');
    if (refreshHistoryBtn) {
        refreshHistoryBtn.addEventListener('click', fetchHistory);
    }

    function showScreen(id) {
        Object.values(screens).forEach(s => s.classList.add('hidden'));
        screens[id].classList.remove('hidden');
    }

    // Language Toggle logic
    langToggle.addEventListener('click', () => {
        state.language = state.language === 'en' ? 'ar' : 'en';
        document.documentElement.dir = state.language === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = state.language;
        showToast(`Language switched to ${state.language === 'ar' ? 'Arabic' : 'English'}`);
    });

    // File Handlers
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-active');
    });

    dropZone.addEventListener('dragleave', (e) => {
        // Only remove if we're leaving the drop zone itself, not a child
        if (e.target === dropZone) {
            dropZone.classList.remove('drag-active');
        }
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-active');
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) handleFile(file);
    });

    async function handleFile(file) {
        state.currentFile = file;
        docNameDisplay.textContent = file.name;
        showScreen('editor');
        navItems.forEach(ni => {
            ni.classList.remove('active');
            if (ni.getAttribute('data-tab') === 'editor') ni.classList.add('active');
        });

        parserLoader.classList.remove('hidden');
        docContent.innerHTML = '';

        try {
            if (file.name.endsWith('.pdf')) {
                await parsePDF(file);
            } else if (file.name.endsWith('.docx')) {
                await parseWord(file);
            } else {
                throw new Error('Unsupported file format');
            }
            renderEditor();
            saveButton.classList.remove('hidden');
            exportButton.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            showToast('Error parsing file: ' + error.message, 'error');
            showScreen('upload');
        } finally {
            parserLoader.classList.add('hidden');
        }
    }

    // PDF Parsing Heuristics
    async function parsePDF(file) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const sections = [];

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();

            // Heuristic for header: font size significantly larger than median
            const items = textContent.items;
            if (items.length === 0) continue;

            // Simple line grouping
            let currentLine = '';
            let lastY = -1;
            let lastSize = -1;

            items.forEach(item => {
                const y = item.transform[5];
                const height = item.transform[3];

                if (Math.abs(y - lastY) > 5) { // New line
                    if (currentLine.trim()) {
                        sections.push({
                            type: lastSize > 12 ? 'header' : 'paragraph',
                            content: currentLine.trim()
                        });
                    }
                    currentLine = item.str;
                } else {
                    currentLine += item.str;
                }
                lastY = y;
                lastSize = height;
            });

            if (currentLine.trim()) {
                sections.push({
                    type: lastSize > 12 ? 'header' : 'paragraph',
                    content: currentLine.trim()
                });
            }
        }

        state.sections = sections;
    }

    // Word Parsing (using Mammoth.js)
    async function parseWord(file) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = result.value;

        const sections = [];
        Array.from(tempDiv.children).forEach(el => {
            if (['H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(el.tagName)) {
                sections.push({ type: 'header', content: el.textContent });
            } else if (el.tagName === 'P' && el.textContent.trim()) {
                sections.push({ type: 'paragraph', content: el.textContent });
            }
        });

        state.sections = sections;
    }

    function renderEditor() {
        docContent.innerHTML = '';
        state.sections.forEach((section, index) => {
            const container = document.createElement('div');
            container.className = 'doc-section';

            const label = document.createElement('div');
            label.className = 'section-label';
            label.textContent = section.type;

            let editor;
            if (section.type === 'header') {
                editor = document.createElement('input');
                editor.className = 'doc-header';
                editor.value = section.content;
            } else {
                editor = document.createElement('textarea');
                editor.className = 'doc-paragraph';
                editor.value = section.content;
                // Auto-resize
                editor.style.height = 'auto';
                setTimeout(() => editor.style.height = editor.scrollHeight + 'px', 0);
                editor.addEventListener('input', function () {
                    this.style.height = 'auto';
                    this.style.height = this.scrollHeight + 'px';
                });
            }

            editor.addEventListener('input', (e) => {
                state.sections[index].content = e.target.value;
            });

            container.appendChild(label);
            container.appendChild(editor);
            docContent.appendChild(container);
        });
    }

    // Google Sheets Integration
    saveButton.addEventListener('click', async () => {
        if (!state.sheetsUrl) {
            const url = prompt('Please enter your Google Apps Script Web App URL for Google Sheets integration:');
            if (url) {
                state.sheetsUrl = url;
                localStorage.setItem('google_sheets_url', url);
            } else {
                return;
            }
        }

        saveButton.disabled = true;
        saveButton.innerHTML = '<div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> Sending...';

        try {
            const response = await fetch(state.sheetsUrl, {
                method: 'POST',
                mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save',
                    filename: state.currentFile.name,
                    timestamp: new Date().toISOString(),
                    content: state.sections
                })
            });
            showToast('Document saved to Google Sheets!');
        } catch (error) {
            showToast('Failed to save to Google Sheets. Check your CORS/API URL.', 'error');
        } finally {
            saveButton.disabled = false;
            saveButton.innerHTML = '<i data-lucide="save" class="w-4 h-4"></i> Save to Sheet';
            lucide.createIcons();
        }
    });

    // Regeneration
    exportButton.addEventListener('click', () => {
        const element = document.getElementById('document-content');
        const opt = {
            margin: 1,
            filename: `edited_${state.currentFile.name.replace('.docx', '.pdf')}`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };

        // Temporary hide labels for clean export
        const labels = element.querySelectorAll('.section-label');
        labels.forEach(l => l.style.display = 'none');

        html2pdf().set(opt).from(element).save().then(() => {
            labels.forEach(l => l.style.display = '');
            showToast('PDF exported successfully!');
        });
    });

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type === 'error' ? 'border-red-500' : ''}`;

        const icon = type === 'success' ? 'check-circle' : 'alert-circle';
        toast.innerHTML = `
            <i data-lucide="${icon}" class="w-5 h-5 ${type === 'success' ? 'text-green-400' : 'text-red-400'}"></i>
            <span>${message}</span>
        `;

        document.getElementById('toast-container').appendChild(toast);
        lucide.createIcons();

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(20px)';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
});
