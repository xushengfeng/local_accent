import { view, txt, button, input, textarea, p, select, addStyle, initDKH } from 'dkh-ui';
import { storage } from './storage';
import { recordingManager } from './recording';
import type { Sentence, Recording, UserSettings } from './types';

initDKH({ pureStyle: true });

let currentTab: 'sentences' | 'settings' | 'statistics' = 'sentences';
let sentences: Sentence[] = [];
let recordings: Recording[] = [];
let settings: UserSettings = { hometown: null, lastExportAt: null };
let addPanelOpen = false;
let longPressTimer: number | null = null;
let sortOrder: 'unrecorded' | 'recorded' | 'newest' | 'oldest' = 'unrecorded';

addStyle({
  '*': { 'box-sizing': 'border-box', margin: '0', padding: '0' },
  'html, body': { height: '100%', 'font-family': '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', 'font-size': '14px', color: '#333', 'background-color': '#f5f5f5' },
  '#app': { display: 'flex', 'flex-direction': 'column', height: '100vh' },
  '.app-container': { display: 'flex', 'flex-direction': 'column', height: '100%', flex: '1', overflow: 'hidden' },
  '.header': { padding: '8px 12px', 'background-color': '#fff', 'border-bottom': '1px solid #e0e0e0', display: 'flex', 'align-items': 'center', 'justify-content': 'space-between', flexShrink: '0' },
  '.header-title': { 'font-size': '15px', 'font-weight': '600' },
  '.content': { flex: '1', overflow: 'auto', '-webkit-overflow-scrolling': 'touch' },
  '.bottom-nav': { display: 'flex', 'background-color': '#fff', 'border-top': '1px solid #e0e0e0', flexShrink: '0' },
  '.nav-item': { flex: '1', display: 'flex', 'flex-direction': 'column', 'align-items': 'center', padding: '6px 0', cursor: 'pointer', 'background-color': 'transparent', border: 'none', color: '#666', 'font-size': '10px' },
  '.nav-item.active': { color: '#000' },
  '.nav-icon': { 'font-size': '18px', 'margin-bottom': '1px' },
  '.list-item': { 'background-color': '#fff', padding: '10px 12px', 'border-bottom': '1px solid #e0e0e0', 'user-select': 'none', '-webkit-user-select': 'none' },
  '.sentence-row': { display: 'flex', 'align-items': 'center', gap: '8px' },
  '.sentence-text': { 'font-size': '14px', 'line-height': '1.4', flex: '1', 'min-width': '0', 'word-break': 'break-word' },
  '.sentence-actions-right': { display: 'flex', gap: '6px', 'align-items': 'center', flexShrink: '0' },
  '.btn-sm': { padding: '4px 10px', border: '1px solid #ddd', 'background-color': '#fff', 'font-size': '12px', cursor: 'pointer' },
  '.btn-record': { 'background-color': '#000', color: '#fff', border: 'none' },
  '.btn-play': { 'background-color': '#f0f0f0', border: 'none' },
  '.add-panel': { 'background-color': '#fff', 'border-bottom': '1px solid #e0e0e0', overflow: 'hidden', 'max-height': '0', transition: 'max-height 0.3s ease' },
  '.add-panel.open': { 'max-height': '200px' },
  '.add-panel textarea': { width: '100%', height: '60px', border: '1px solid #ddd', padding: '6px', 'font-size': '13px', resize: 'none' },
  '.add-panel-actions': { display: 'flex', gap: '6px', 'margin-top': '6px' },
  '.sort-bar': { display: 'flex', 'align-items': 'center', gap: '8px', padding: '6px 12px', 'background-color': '#fff', 'border-bottom': '1px solid #e0e0e0', 'font-size': '12px' },
  '.sort-label': { color: '#666' },
  '.sort-select': { padding: '2px 6px', border: '1px solid #ddd', 'font-size': '12px', 'background-color': '#fff' },
  '.settings-section': { 'background-color': '#fff', 'border-bottom': '1px solid #e0e0e0', padding: '12px' },
  '.settings-label': { 'font-size': '13px', color: '#666', 'margin-bottom': '6px' },
  '.settings-input': { width: '100%', padding: '6px', border: '1px solid #ddd', 'font-size': '13px' },
  '.stats-grid': { display: 'grid', 'grid-template-columns': 'repeat(2, 1fr)', 'background-color': '#fff', 'border-bottom': '1px solid #e0e0e0' },
  '.stat-item': { padding: '12px', 'text-align': 'center', 'border-right': '1px solid #e0e0e0', 'border-bottom': '1px solid #e0e0e0' },
  '.stat-value': { 'font-size': '20px', 'font-weight': '600' },
  '.stat-label': { 'font-size': '11px', color: '#666', 'margin-top': '2px' },
  '.recording-indicator': { display: 'inline-block', width: '8px', height: '8px', 'background-color': '#ff3b30', 'border-radius': '50%', 'margin-right': '4px' },
  '.empty-state': { padding: '30px 12px', 'text-align': 'center', color: '#999', 'font-size': '13px' },
  '.toggle-btn': { 'background-color': 'transparent', border: 'none', cursor: 'pointer', padding: '4px', 'font-size': '13px' },
  '.modal-overlay': { position: 'fixed', top: '0', left: '0', right: '0', bottom: '0', 'background-color': 'rgba(0,0,0,0.5)', display: 'flex', 'align-items': 'center', 'justify-content': 'center', 'z-index': '1000' },
  '.modal': { 'background-color': '#fff', padding: '16px', 'min-width': '220px', 'text-align': 'center' },
  '.modal-title': { 'font-size': '14px', 'margin-bottom': '12px' },
  '.modal-actions': { display: 'flex', 'justify-content': 'center', gap: '10px' },
  '.modal-btn': { padding: '6px 16px', border: 'none', cursor: 'pointer', 'font-size': '13px' },
  '.modal-btn-cancel': { 'background-color': '#f0f0f0' },
  '.modal-btn-confirm': { 'background-color': '#ff3b30', color: '#fff' },
  '.map-container': { width: '100%', height: '200px', 'background-color': '#e8e8e8', 'margin-bottom': '8px', position: 'relative', overflow: 'hidden' },
  '.map-placeholder': { width: '100%', height: '100%', display: 'flex', 'align-items': 'center', 'justify-content': 'center', color: '#666', 'font-size': '13px' },
  '.location-info': { 'font-size': '12px', color: '#333', 'margin-bottom': '6px' }
});

function createApp() {
  const app = view().class('app-container');

  const header = view().class('header')
    .add(txt('乡音收集').class('header-title'))
    .add(button(addPanelOpen ? '收起' : '添加')
      .class('toggle-btn')
      .on('click', () => {
        addPanelOpen = !addPanelOpen;
        renderContent();
      }));

  const contentArea = view().class('content');

  const bottomNav = view().class('bottom-nav');

  const navItems = [
    { key: 'sentences' as const, icon: '☰', label: '句子' },
    { key: 'settings' as const, icon: '⚙', label: '设置' },
    { key: 'statistics' as const, icon: '◉', label: '统计' }
  ];

  const navButtons = navItems.map(item => {
    const btn = button()
      .class('nav-item')
      .add(txt(item.icon).class('nav-icon'))
      .add(txt(item.label))
      .on('click', () => switchTab(item.key));
    return btn;
  });

  bottomNav.add(navButtons);

  app.add([header, contentArea, bottomNav]);

  function switchTab(tab: typeof currentTab) {
    currentTab = tab;
    updateNav();
    renderContent();
  }

  function updateNav() {
    navButtons.forEach((btn, i) => {
      if (navItems[i].key === currentTab) {
        btn.class('active');
      } else {
        btn.el.classList.remove('active');
      }
    });
  }

  function showModal(title: string, onConfirm: () => void) {
    const overlay = view().class('modal-overlay');
    const modal = view().class('modal');
    const titleEl = p(title).class('modal-title');
    const actions = view('x').class('modal-actions');
    
    const cancelBtn = button('取消')
      .class('modal-btn', 'modal-btn-cancel')
      .on('click', () => overlay.remove());
    
    const confirmBtn = button('删除')
      .class('modal-btn', 'modal-btn-confirm')
      .on('click', () => {
        onConfirm();
        overlay.remove();
      });

    actions.add([cancelBtn, confirmBtn]);
    modal.add([titleEl, actions]);
    overlay.add(modal);
    
    overlay.on('click', (e) => {
      if (e.target === overlay.el) overlay.remove();
    });

    app.add(overlay);
  }

  function getSortedSentences(): Sentence[] {
    const sorted = [...sentences];
    
    switch (sortOrder) {
      case 'unrecorded':
        sorted.sort((a, b) => {
          const aHas = recordings.some(r => r.sentenceId === a.id) ? 1 : 0;
          const bHas = recordings.some(r => r.sentenceId === b.id) ? 1 : 0;
          return aHas - bHas;
        });
        break;
      case 'recorded':
        sorted.sort((a, b) => {
          const aHas = recordings.some(r => r.sentenceId === a.id) ? 1 : 0;
          const bHas = recordings.some(r => r.sentenceId === b.id) ? 1 : 0;
          return bHas - aHas;
        });
        break;
      case 'newest':
        sorted.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case 'oldest':
        sorted.sort((a, b) => a.createdAt - b.createdAt);
        break;
    }
    
    return sorted;
  }

  function renderContent() {
    contentArea.clear();
    if (currentTab === 'sentences') renderSentences();
    else if (currentTab === 'settings') renderSettings();
    else if (currentTab === 'statistics') renderStatistics();
  }

  function renderSentences() {
    const addPanel = view().class('add-panel' + (addPanelOpen ? ' open' : ''));

    const textareaEl = textarea('输入句子，每行一个...')
      .style({ width: '100%', height: '60px', border: '1px solid #ddd', padding: '6px', 'font-size': '13px', resize: 'none' });

    const addPanelActions = view('x').class('add-panel-actions');

    const addBtn = button('添加')
      .class('btn-sm')
      .on('click', async () => {
        const text = textareaEl.gv.trim();
        if (!text) return;

        const lines = text.split('\n').filter((l: string) => l.trim());
        const existingTexts = new Set(sentences.map(s => s.text));
        let added = 0;

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed && !existingTexts.has(trimmed)) {
            await storage.addSentence({
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              text: trimmed,
              source: 'custom',
              createdAt: Date.now()
            });
            existingTexts.add(trimmed);
            added++;
          }
        }

        if (added > 0) {
          textareaEl.sv('');
          await loadData();
          renderContent();
        }
      });

    const loadDefaultBtn = button('加载默认')
      .class('btn-sm')
      .on('click', async () => {
        const response = await fetch('/src/default-sentences.txt');
        const text = await response.text();
        textareaEl.sv(text);
      });

    addPanelActions.add([addBtn, loadDefaultBtn]);
    addPanel.add([textareaEl, addPanelActions]);
    contentArea.add(addPanel);

    const sortBar = view('x').class('sort-bar')
      .add(txt('排序:').class('sort-label'));

    const sortSelectEl = document.createElement('select');
    sortSelectEl.className = 'sort-select';
    sortSelectEl.innerHTML = `
      <option value="unrecorded">未录音优先</option>
      <option value="recorded">已录音优先</option>
      <option value="newest">最新添加</option>
      <option value="oldest">最早添加</option>
    `;
    sortSelectEl.value = sortOrder;
    sortSelectEl.onchange = () => {
      sortOrder = sortSelectEl.value as typeof sortOrder;
      renderContent();
    };

    sortBar.add(sortSelectEl);
    contentArea.add(sortBar);

    if (sentences.length === 0) {
      contentArea.add(view().class('empty-state').add(txt('暂无句子，点击"添加"开始')));
      return;
    }

    const sortedSentences = getSortedSentences();

    sortedSentences.forEach(sentence => {
      const recording = recordings.find(r => r.sentenceId === sentence.id);

      const item = view().class('list-item');

      item.el.addEventListener('pointerdown', () => {
        longPressTimer = window.setTimeout(() => {
          showModal(`删除「${sentence.text}」？`, async () => {
            if (recording) await storage.deleteRecording(recording.id);
            await storage.deleteSentence(sentence.id);
            await loadData();
            renderContent();
          });
        }, 500);
      });

      item.el.addEventListener('pointerup', () => {
        if (longPressTimer) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
      });

      item.el.addEventListener('pointerleave', () => {
        if (longPressTimer) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
      });

      const textEl = p(sentence.text).class('sentence-text');

      const rightActions = view('x').class('sentence-actions-right');

      if (recording) {
        const playBtn = button('播放')
          .class('btn-sm', 'btn-play')
          .on('click', async () => {
            try {
              await recordingManager.playAudio(recording.audioBlob);
            } catch (error) {
              alert('播放失败');
            }
          });
        rightActions.add(playBtn);
      }

      const recordBtn = button(recording ? '重录' : '录音')
        .class('btn-sm', 'btn-record')
        .on('click', async () => {
          if (recordingManager.isRecording()) {
            try {
              const { audioBlob, duration } = await recordingManager.stopRecording();
              if (recording) {
                await storage.deleteRecording(recording.id);
              }
              await storage.addRecording({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                sentenceId: sentence.id,
                audioBlob,
                duration,
                createdAt: Date.now()
              });
              await loadData();
              renderContent();
            } catch (error) {
              alert('录音失败');
            }
          } else {
            try {
              await recordingManager.startRecording();
              recordBtn.el.innerHTML = '<span class="recording-indicator"></span>停止';
            } catch (error) {
              alert('录音启动失败');
            }
          }
        });

      rightActions.add(recordBtn);

      const row = view('x').class('sentence-row');
      row.add([textEl, rightActions]);
      item.add(row);
      contentArea.add(item);
    });
  }

  function renderSettings() {
    const hometownSection = view().class('settings-section')
      .add(txt('家乡位置').class('settings-label'));

    const mapContainer = view().class('map-container');

    if (settings.hometown) {
      mapContainer.add(p(settings.hometown).class('location-info'));
    } else {
      mapContainer.add(p('点击下方按钮定位').class('map-placeholder'));
    }

    const locateBtn = button('定位当前位置')
      .class('btn-sm')
      .style({ 'margin-bottom': '8px' })
      .on('click', async () => {
        if (!navigator.geolocation) {
          alert('浏览器不支持定位功能');
          return;
        }

        locateBtn.el.textContent = '定位中...';
        locateBtn.el.disabled = true;

        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            
            try {
              const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=zh-CN`
              );
              const data = await response.json();
              
              const name = data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
              settings.hometown = name;
              settings.latitude = latitude;
              settings.longitude = longitude;
              await storage.saveSettings(settings);
              
              mapContainer.clear().add(p(name).class('location-info'));
              locationInput.sv(name);
            } catch {
              const coordStr = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
              settings.hometown = coordStr;
              settings.latitude = latitude;
              settings.longitude = longitude;
              await storage.saveSettings(settings);
              mapContainer.clear().add(p(coordStr).class('location-info'));
              locationInput.sv(coordStr);
            }

            locateBtn.el.textContent = '定位当前位置';
            locateBtn.el.disabled = false;
          },
          (error) => {
            alert('定位失败: ' + error.message);
            locateBtn.el.textContent = '定位当前位置';
            locateBtn.el.disabled = false;
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      });

    const locationInput = input('text')
      .class('settings-input')
      .attr({ placeholder: '或手动输入家乡名称...' })
      .sv(settings.hometown || '');

    const saveBtn = button('保存')
      .class('btn-sm')
      .style({ 'margin-top': '6px' })
      .on('click', async () => {
        const name = locationInput.gv.trim();
        if (!name) return;
        settings.hometown = name;
        await storage.saveSettings(settings);
        mapContainer.clear().add(p(name).class('location-info'));
        alert('已保存');
      });

    hometownSection.add([mapContainer, locateBtn, locationInput, saveBtn]);
    contentArea.add(hometownSection);

    const dataSection = view().class('settings-section')
      .add(txt('数据管理').class('settings-label'));

    const btnGroup = view('x').style({ gap: '6px' });

    const exportBtn = button('导出数据')
      .class('btn-sm')
      .on('click', async () => {
        try {
          const data = await storage.exportData();
          const json = JSON.stringify(data, null, 2);
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `乡音收集_${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          settings.lastExportAt = Date.now();
          await storage.saveSettings(settings);
        } catch (error) {
          alert('导出失败');
        }
      });

    const importBtn = button('导入数据')
      .class('btn-sm')
      .on('click', () => {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        fileInput.onchange = async (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) return;
          try {
            const text = await file.text();
            const data = JSON.parse(text);
            await storage.importData(data);
            await loadData();
            alert('导入成功');
            renderContent();
          } catch (error) {
            alert('导入失败');
          }
        };
        fileInput.click();
      });

    btnGroup.add([exportBtn, importBtn]);
    dataSection.add(btnGroup);
    contentArea.add(dataSection);
  }

  function renderStatistics() {
    const totalRecordings = recordings.length;
    const totalDuration = recordings.reduce((sum, r) => sum + r.duration, 0);
    const totalTextLength = sentences.reduce((sum, s) => sum + s.text.length, 0);

    const statsGrid = view().class('stats-grid');

    const stats = [
      { value: totalRecordings.toString(), label: '录音数' },
      { value: recordingManager.formatDuration(totalDuration), label: '总时长' },
      { value: `${totalTextLength}`, label: '文字数' },
      { value: sentences.length.toString(), label: '句子数' }
    ];

    stats.forEach(stat => {
      statsGrid.add(
        view().class('stat-item')
          .add(txt(stat.value).class('stat-value'))
          .add(txt(stat.label).class('stat-label'))
      );
    });

    contentArea.add(statsGrid);

    if (recordings.length > 0) {
      const recentSection = view().class('settings-section')
        .add(txt('最近录音').class('settings-label'));

      const recentRecordings = [...recordings]
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 10);

      recentRecordings.forEach(recording => {
        const sentence = sentences.find(s => s.id === recording.sentenceId);
        const item = view('x')
          .style({ 'padding': '6px 0', 'border-bottom': '1px solid #f0f0f0' })
          .add(txt(sentence?.text || '').style({ flex: '1', 'font-size': '12px' }))
          .add(txt(recordingManager.formatDuration(recording.duration)).style({ color: '#666', 'font-size': '11px' }));
        recentSection.add(item);
      });

      contentArea.add(recentSection);
    }
  }

  async function init() {
    await storage.init();
    await loadData();
    updateNav();
    renderContent();
  }

  async function loadData() {
    sentences = await storage.getSentences();
    recordings = await storage.getRecordings();
    settings = await storage.getSettings();
  }

  init();

  return app;
}

const app = createApp();
app.addInto(document.getElementById('app')!);