(function() {
  let notepad = null;
  let spotlight = null;
  let isVisible = false;
  let spotlightVisible = false;
  let isDragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let autoSaveInterval = null;
  let hasUnsavedChanges = false;

  const currentUrl = window.location.href;

  function createNotepad() {
    notepad = document.createElement('div');
    notepad.id = 'quicknotes-notepad';
    notepad.innerHTML = `
      <div class="quicknotes-header">
        <span class="quicknotes-title">QuickNotes</span>
        <div class="quicknotes-header-buttons">
          <button class="quicknotes-minimize" title="Minimize">−</button>
          <button class="quicknotes-close" title="Close">×</button>
        </div>
      </div>
      <textarea class="quicknotes-textarea" placeholder="Type your note here..."></textarea>
      <div class="quicknotes-footer">
        <span class="quicknotes-status"></span>
        <button class="quicknotes-save">Save</button>
      </div>
    `;
    document.body.appendChild(notepad);

    notepad.querySelector('.quicknotes-close').addEventListener('click', hideNotepad);
    notepad.querySelector('.quicknotes-minimize').addEventListener('click', minimizeNotepad);
    notepad.querySelector('.quicknotes-save').addEventListener('click', saveNow);

    const header = notepad.querySelector('.quicknotes-header');
    header.addEventListener('mousedown', startDrag);

    const textarea = notepad.querySelector('.quicknotes-textarea');
    textarea.addEventListener('input', handleInput);
    textarea.addEventListener('dragstart', (e) => e.stopPropagation());

    loadNotes();
    positionNotepad();
    startAutoSave();
  }

  function createSpotlight() {
    spotlight = document.createElement('div');
    spotlight.id = 'quicknotes-spotlight';
    spotlight.innerHTML = `
      <div class="quicknotes-spotlight-container">
        <input type="text" class="quicknotes-spotlight-input" placeholder="Search the web..." autofocus>
        <div class="quicknotes-spotlight-results"></div>
      </div>
    `;
    document.body.appendChild(spotlight);

    const input = spotlight.querySelector('.quicknotes-spotlight-input');
    input.addEventListener('keydown', handleSpotlightKeydown);
    input.addEventListener('input', handleSpotlightInput);
  }

  function handleSpotlightKeydown(e) {
    if (e.key === 'Escape') {
      hideSpotlight();
    } else if (e.key === 'Enter') {
      const query = e.target.value.trim();
      if (query) {
        openSearchInNewTab(query);
        hideSpotlight();
      }
    }
  }

  let spotlightSearchTimer = null;

  function handleSpotlightInput(e) {
    const input = e.target;
    const query = input.value.trim();

    const resultsContainer = spotlight.querySelector('.quicknotes-spotlight-results');

    if (spotlightSearchTimer) {
      clearTimeout(spotlightSearchTimer);
      spotlightSearchTimer = null;
    }

    if (!query) {
      resultsContainer.innerHTML = '';
      return;
    }

    resultsContainer.innerHTML = '<div class="quicknotes-spotlight-loading">Searching...</div>';

    spotlightSearchTimer = setTimeout(() => {
      performWebSearch(query, (results) => {
        displaySpotlightResults(results);
      });
    }, 300);
  }

  function performWebSearch(query, callback) {
    const url = `https://api.allorigins.win/get?url=${encodeURIComponent(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`)}`;

    fetch(url)
      .then(res => res.json())
      .then(wrapper => {
        try {
          const data = JSON.parse(wrapper.contents);
          callback(data);
        } catch (e) {
          callback({ RelatedTopics: [], Answer: 'Error parsing results' });
        }
      })
      .catch(err => {
        callback({ RelatedTopics: [], Answer: 'Error: ' + err.message });
      });
  }

  function displaySpotlightResults(data) {
    const resultsContainer = spotlight.querySelector('.quicknotes-spotlight-results');
    let html = '';

    if (data.AbstractText) {
      html += `<div class="quicknotes-spotlight-abstract">${data.AbstractText}</div>`;
    }

    if (data.RelatedTopics && data.RelatedTopics.length > 0) {
      data.RelatedTopics.slice(0, 5).forEach((topic) => {
        if (topic.Text && topic.FirstURL) {
          html += `<a href="${topic.FirstURL}" target="_blank" class="quicknotes-spotlight-result">${topic.Text}</a>`;
        }
      });
    }

    if (!html) {
      html = '<div class="quicknotes-spotlight-empty">Press Enter to search in new tab</div>';
    }

    resultsContainer.innerHTML = html;
  }

  function openSearchInNewTab(query) {
    const searchUrl = `https://duckduckgo.com/?q=${encodeURIComponent(query)}`;
    window.open(searchUrl, '_blank');
  }

  function showSpotlight() {
    if (!spotlight) createSpotlight();
    spotlight.classList.remove('hidden');
    spotlightVisible = true;
    const input = spotlight.querySelector('.quicknotes-spotlight-input');
    input.value = '';
    spotlight.querySelector('.quicknotes-spotlight-results').innerHTML = '';
    setTimeout(() => input.focus(), 50);
  }

  function hideSpotlight() {
    if (spotlight) {
      spotlight.classList.add('hidden');
      spotlightVisible = false;
    }
  }

  function toggleSpotlight() {
    if (spotlightVisible) {
      hideSpotlight();
    } else {
      showSpotlight();
    }
  }

  function startAutoSave() {
    autoSaveInterval = setInterval(() => {
      if (hasUnsavedChanges) {
        saveNow();
      }
    }, 30000);
  }

  function positionNotepad() {
    if (!notepad) return;
    notepad.style.right = '20px';
    notepad.style.bottom = '20px';
  }

  function startDrag(e) {
    if (e.target.tagName === 'BUTTON' || e.target.closest('.quicknotes-header-buttons')) return;
    isDragging = true;
    const rect = notepad.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    notepad.classList.add('dragging');

    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', stopDrag);
  }

  function drag(e) {
    if (!isDragging || !notepad) return;
    notepad.style.left = (e.clientX - dragOffsetX) + 'px';
    notepad.style.top = (e.clientY - dragOffsetY) + 'px';
    notepad.style.right = 'auto';
    notepad.style.bottom = 'auto';
  }

  function stopDrag() {
    isDragging = false;
    if (notepad) notepad.classList.remove('dragging');
    document.removeEventListener('mousemove', drag);
    document.removeEventListener('mouseup', stopDrag);
  }

  function minimizeNotepad() {
    notepad.classList.toggle('minimized');
  }

  let aiSearchTimer = null;

  function handleInput(e) {
    const textarea = notepad.querySelector('.quicknotes-textarea');
    const value = textarea.value;

    if (aiSearchTimer) {
      clearTimeout(aiSearchTimer);
      aiSearchTimer = null;
    }

    if (value.includes('@ai ') && !e.aiProcessed) {
      const lastAiIndex = value.lastIndexOf('@ai ');
      const textBeforeAi = value.substring(0, lastAiIndex);
      const textAfterAi = value.substring(lastAiIndex + 4);

      textarea.aiPendingQuery = { lastAiIndex, textBeforeAi, textAfterAi };
      const status = notepad.querySelector('.quicknotes-status');
      status.textContent = 'Searching in 5s...';
      status.classList.add('ai-searching');

      aiSearchTimer = setTimeout(() => {
        if (textarea.aiPendingQuery) {
          const { lastAiIndex, textBeforeAi, textAfterAi } = textarea.aiPendingQuery;
          const query = textAfterAi.trim();
          if (query.length > 0) {
            textarea.aiProcessed = true;
            searchAI(query, (results) => {
              const responseText = '\n' + formatAIResults(results);
              textarea.value = textBeforeAi + '@ai ' + query + responseText;
              delete textarea.aiPendingQuery;
              delete textarea.aiProcessed;
              aiSearchTimer = null;
              handleInput({ aiProcessed: true });
            });
          }
        }
      }, 5000);

      return;
    }

    if (!value.includes('@ai ')) {
      const status = notepad.querySelector('.quicknotes-status');
      status.textContent = 'Unsaved';
      status.classList.add('unsaved');
      hasUnsavedChanges = true;
    }
  }

  function searchAI(query, callback) {
    const status = notepad.querySelector('.quicknotes-status');
    status.textContent = 'Searching...';
    status.classList.add('ai-searching');

    const url = `https://api.allorigins.win/get?url=${encodeURIComponent(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`)}`;

    fetch(url)
      .then(res => res.json())
      .then(wrapper => {
        status.textContent = 'Ready';
        status.classList.remove('ai-searching');
        try {
          const data = JSON.parse(wrapper.contents);
          console.log('DuckDuckGo response:', data);
          callback(data);
        } catch (e) {
          console.error('Parse error:', e, wrapper.contents);
          callback({ Answer: 'Parse error', RelatedTopics: [] });
        }
      })
      .catch(err => {
        status.textContent = 'Ready';
        status.classList.remove('ai-searching');
        console.error('Search error:', err);
        callback({ Answer: 'Error: ' + err.message, RelatedTopics: [] });
      });
  }

  function formatAIResults(data) {
    let output = '';

    if (data.AbstractText) {
      output += data.AbstractText + '\n';
    } else if (data.Answer) {
      output += data.Answer + '\n';
    } else if (data.Definition) {
      output += data.Definition + '\n';
    }

    if (data.RelatedTopics && data.RelatedTopics.length > 0) {
      data.RelatedTopics.forEach((topic) => {
        if (topic.Text) {
          output += '• ' + topic.Text + '\n';
        } else if (topic.Topics) {
          topic.Topics.forEach((sub) => {
            if (sub.Text) {
              output += '• ' + sub.Text + '\n';
            }
          });
        }
      });
    }

    if (!output) {
      output = 'No results found.';
    }

    return output.trim();
  }

  function saveNow() {
    const textarea = notepad.querySelector('.quicknotes-textarea');
    const status = notepad.querySelector('.quicknotes-status');
    saveNote(textarea.value);
    status.textContent = 'Saved';
    status.classList.remove('unsaved');
    hasUnsavedChanges = false;
  }

  function saveNote(text) {
    if (!text.trim()) return;

    chrome.storage.local.get(['notes'], (result) => {
      const notes = result.notes || {};
      if (!notes[currentUrl]) {
        notes[currentUrl] = [];
      }

      notes[currentUrl].push({
        text: text,
        timestamp: Date.now()
      });

      chrome.storage.local.set({ notes });
    });
  }

  function loadNotes() {
    chrome.storage.local.get(['notes'], (result) => {
      const notes = result.notes || {};
      const urlNotes = notes[currentUrl];
      const status = notepad.querySelector('.quicknotes-status');

      if (urlNotes && urlNotes.length > 0) {
        const latestNote = urlNotes[urlNotes.length - 1];
        notepad.querySelector('.quicknotes-textarea').value = latestNote.text;
        status.textContent = 'Ready';
      } else {
        status.textContent = 'Ready';
      }
    });
  }

  function showNotepad() {
    if (!notepad) createNotepad();
    notepad.classList.remove('hidden');
    isVisible = true;
    notepad.querySelector('.quicknotes-textarea').focus();
  }

  function hideNotepad() {
    if (notepad) {
      notepad.classList.add('hidden');
      isVisible = false;
    }
  }

  function toggleNotepad() {
    if (isVisible) {
      hideNotepad();
    } else {
      showNotepad();
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggle-notepad') {
      toggleNotepad();
    } else if (message.action === 'spotlight-search') {
      toggleSpotlight();
    }
  });

  createNotepad();
  createSpotlight();
  hideNotepad();
  hideSpotlight();
})();