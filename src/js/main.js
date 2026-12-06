// PDF 下載功能
document.addEventListener('DOMContentLoaded', function() {
    const downloadBtn = document.getElementById('download-pdf');
    const resumeContent = document.getElementById('resume-content');

    downloadBtn?.addEventListener('click', async function() {
        if (downloadBtn.disabled) return;
        downloadBtn.disabled = true;
        showMessage('正在生成 PDF，請稍候...', 'info');
        const dock = document.createElement('div');
        dock.className = 'resume-pdf-dock';
        dock.setAttribute('aria-hidden', 'true');
        document.body.append(dock);

        try {
            if (typeof html2pdf !== 'function') throw new Error('PDF 轉換元件未載入');
            const sheets = buildResumePdfSheets(resumeContent);
            dock.append(...sheets);
            await document.fonts?.ready;
            await Promise.all(Array.from(dock.querySelectorAll('img'), img => img.decode().catch(() => {})));

            const options = {
                margin: 11,
                enableLinks: false,
                html2canvas: {
                    scale: 2,
                    windowWidth: 1200,
                    // 擷取容器固定在視窗頂端，不沿用履歷頁面的捲動位置。
                    scrollX: 0,
                    scrollY: 0,
                    useCORS: true,
                    backgroundColor: '#fff'
                },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true }
            };
            let pdf;
            for (const sheet of sheets) {
                const worker = html2pdf().set(options).from(sheet);
                const container = await worker.toContainer().get('container');
                // 固定擷取原點，避免窄視窗把 A4 容器置中後裁掉右側。
                Object.assign(container.style, { left: '0', right: 'auto', margin: '0' });
                const canvas = await worker.toCanvas().get('canvas');
                if (!canvas.width || !canvas.height) throw new Error('PDF 頁面未正確繪製');
                if (!pdf) {
                    pdf = await worker.toPdf().get('pdf');
                    const seedPages = pdf.getNumberOfPages();
                    pdf.addPage();
                    for (let page = seedPages; page > 0; page--) pdf.deletePage(page);
                } else {
                    pdf.addPage();
                }
                const scale = Math.min(188 / canvas.width, 275 / canvas.height);
                const width = canvas.width * scale;
                pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', (210 - width) / 2, 11, width, canvas.height * scale);
            }
            pdf.save('蘇明凱_履歷.pdf');
            showMessage('PDF 下載成功！', 'success');
        } catch (error) {
            showMessage('PDF 下載失敗，請確認以 HTTP 開啟頁面後重試', 'error');
            console.error('PDF 生成錯誤:', error);
        } finally {
            dock.remove();
            downloadBtn.disabled = false;
        }
    });

    // 圖片替換功能
    const profileImg = document.getElementById('profile-img');
    
    // 圖片載入錯誤處理
    profileImg.addEventListener('error', function() {
        // 如果圖片載入失敗，顯示預設頭像
        this.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCIgdmlld0JveD0iMCAwIDEyMCAxMjAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiByeD0iNjAiIGZpbGw9IiM0YTkwZTIiLz4KPHN2ZyB4PSIzMCIgeT0iMjAiIHdpZHRoPSI2MCIgaGVpZ2h0PSI4MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJ3aGl0ZSI+CjxwYXRoIGQ9Im0xMiAxMmMyLjIxIDAgNC0xLjc5IDQtNHMtMS43OS00LTQtNC00IDEuNzktNCA0IDEuNzkgNCA0IDR6bTAgMmMtMi42NyAwLTggMS4zNC04IDR2MmgxNnYtMmMwLTIuNjYtNS4zMy00LTgtNHoiLz4KPC9zdmc+Cjwvc3ZnPg==';
    });
});

// 顯示訊息函數
function showMessage(message, type) {
    // 創建訊息元素
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    // 設置樣式
    let bgColor = '#dc3545;'; // error default
    if (type === 'success') bgColor = '#28a745;';
    else if (type === 'info') bgColor = '#17a2b8;';
    
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 5px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        transition: all 0.3s ease;
        background-color: ${bgColor}
    `;
    
    // 添加到頁面
    document.body.appendChild(messageDiv);
    
    // 3秒後自動移除
    setTimeout(function() {
        messageDiv.style.opacity = '0';
        messageDiv.style.transform = 'translateX(100%)';
        setTimeout(function() {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 300);
    }, 3000);
}

// 頁面載入動畫
document.addEventListener('DOMContentLoaded', function() {
    // 添加載入動畫效果
    const sections = document.querySelectorAll('section');
    sections.forEach(function(section, index) {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'all 0.6s ease';
        
        setTimeout(function() {
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, index * 100);
    });
});

// 每張 A4 獨立繪製，避免畫布或瀏覽器寬度決定分頁。
function buildResumePdfSheets(root) {
    const header = root?.querySelector('.profile-header');
    const sidebar = root?.querySelector('.left-column');
    const work = root?.querySelector('.right-column .section-card');
    const bio = root?.querySelector('section.autobiography-content');
    if (!header || sidebar?.children.length !== 3 || !work || !bio) {
        throw new Error('缺少匯出所需的履歷區塊');
    }
    const [contact, skills, certificates] = sidebar.children;
    const entries = Array.from(work.querySelectorAll('.experience-item'));

    function cleanClone(node) {
        const clone = node.cloneNode(true);
        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        return clone;
    }

    function makeSheet() {
        const sheet = document.createElement('div');
        sheet.className = 'resume-pdf-sheet';
        return sheet;
    }

    function makeColumns(sheet, leftCards, items, title) {
        const columns = document.createElement('div');
        columns.className = 'resume-pdf-columns';
        const left = document.createElement('div');
        left.append(...leftCards.map(cleanClone));
        const right = document.createElement('section');
        right.className = 'section-card';
        const heading = document.createElement('h2');
        heading.className = 'section-title';
        heading.textContent = title;
        right.append(heading, ...items.map(cleanClone));
        columns.append(left, right);
        sheet.append(columns);
    }

    const first = makeSheet();
    first.append(cleanClone(header));
    makeColumns(first, [contact, certificates], entries.filter(item => item.dataset.pdfPage !== '2'), '開發經驗');
    const second = makeSheet();
    makeColumns(second, [skills], entries.filter(item => item.dataset.pdfPage === '2'), '開發經驗（續）');
    const third = makeSheet();
    third.append(cleanClone(bio));
    return [first, second, third];
}
