document.addEventListener('DOMContentLoaded', loadNotes);

function loadNotes() {
  chrome.storage.local.get(['notes'], (result) => {
    const notes = result.notes || {};
    const container = document.getElementById('notesContainer');
    const emptyState = document.getElementById('emptyState');

    const noteCount = Object.values(notes).reduce((sum, arr) => sum + arr.length, 0);

    if (noteCount === 0) {
      container.innerHTML = '';
      container.appendChild(emptyState);
      emptyState.style.display = 'block';
      return;
    }

    emptyState.style.display = 'none';
    container.innerHTML = '';

    const sortedUrls = Object.keys(notes).sort().reverse();

    sortedUrls.forEach(url => {
      const urlNotes = notes[url];
      if (!urlNotes || urlNotes.length === 0) return;

      const urlSection = document.createElement('div');
      urlSection.className = 'url-section';

      const urlHeader = document.createElement('div');
      urlHeader.className = 'url-header';
      urlHeader.textContent = url;
      urlSection.appendChild(urlHeader);

      urlNotes.forEach((note, index) => {
        const noteItem = document.createElement('div');
        noteItem.className = 'note-item';

        const noteText = document.createElement('div');
        noteText.className = 'note-text';
        noteText.textContent = note.text;

        const noteTime = document.createElement('div');
        noteTime.className = 'note-time';
        noteTime.textContent = formatDate(note.timestamp);

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = '×';
        deleteBtn.title = 'Delete note';
        deleteBtn.onclick = () => deleteNote(url, index);

        noteItem.appendChild(deleteBtn);
        noteItem.appendChild(noteText);
        noteItem.appendChild(noteTime);
        urlSection.appendChild(noteItem);
      });

      container.appendChild(urlSection);
    });
  });
}

function deleteNote(url, index) {
  chrome.storage.local.get(['notes'], (result) => {
    const notes = result.notes || {};

    if (notes[url] && notes[url][index]) {
      notes[url].splice(index, 1);

      if (notes[url].length === 0) {
        delete notes[url];
      }

      chrome.storage.local.set({ notes }, loadNotes);
    }
  });
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + ' min ago';
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' hours ago';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}