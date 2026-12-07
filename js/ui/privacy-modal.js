// atelier-orbital/js/ui/privacy-modal.js
import { createEl, clearElement } from '../core/security.js';
import {
  getConsent,
  saveConsent,
  exportPersonalDataArt20,
  erasePersonalDataArt17
} from '../core/privacy.js';
import { playUiTick } from '../core/audio.js';

export function initPrivacyModal() {
  const bannerEl = document.getElementById('rgpd-banner');
  const openBtn = document.getElementById('btn-rgpd-open');
  const storageCheck = document.getElementById('rgpd-pref-storage');
  const audioCheck = document.getElementById('rgpd-pref-audio');
  const rejectBtn = document.getElementById('btn-rgpd-reject');
  const saveBtn = document.getElementById('btn-rgpd-save');
  const acceptBtn = document.getElementById('btn-rgpd-accept');

  if (!bannerEl) {
    return { openModal() {} };
  }

  const modalDialog = createEl('dialog', {
    className: 'modal-acts',
    attrs: { id: 'modal-privacy-rgpd', 'aria-labelledby': 'privacy-modal-title' }
  });
  document.body.appendChild(modalDialog);

  function syncBannerVisibility() {
    const state = getConsent();
    if (storageCheck) storageCheck.checked = state.decided ? state.storage : true;
    if (audioCheck) audioCheck.checked = state.decided ? state.audio : true;
    bannerEl.hidden = Boolean(state.decided);
  }

  function renderPrivacyDialog() {
    clearElement(modalDialog);
    const state = getConsent();

    const modalStorageBox = createEl('input', {
      attrs: { type: 'checkbox', checked: state.storage ? true : false }
    });
    const modalAudioBox = createEl('input', {
      attrs: { type: 'checkbox', checked: state.audio ? true : false }
    });

    const statusMsg = createEl('p', {
      className: 'form-feedback',
      text: state.decided
        ? `Consentement enregistré le ${new Date(state.updatedAt).toLocaleString('fr-FR')}.`
        : 'Aucun consentement persistant enregistré : mode mémoire volatile uniquement.'
    });

    const closeBtn = createEl('button', {
      className: 'btn btn--utility btn--sm',
      text: 'Fermer',
      attrs: { type: 'button' }
    });
    closeBtn.addEventListener('click', () => {
      playUiTick();
      modalDialog.close();
    });

    const exportBtn = createEl('button', {
      className: 'btn btn--secondary btn--sm',
      text: 'Exporter mes données (Art. 20 JSON)',
      attrs: { type: 'button' }
    });
    exportBtn.addEventListener('click', () => {
      playUiTick();
      const jsonText = exportPersonalDataArt20();
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'orbital-project-donnees-rgpd-art20.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      statusMsg.textContent = 'Archive JSON Article 20 téléchargée.';
    });

    const eraseBtn = createEl('button', {
      className: 'btn btn--utility btn--sm',
      text: 'Tout effacer (Art. 17)',
      attrs: { type: 'button' }
    });
    eraseBtn.style.borderColor = 'var(--color-vermillon)';
    eraseBtn.addEventListener('click', () => {
      playUiTick();
      erasePersonalDataArt17();
      modalStorageBox.checked = false;
      modalAudioBox.checked = false;
      syncBannerVisibility();
      statusMsg.textContent = 'Toutes les données locales ont été purgées (Article 17).';
    });

    const applyBtn = createEl('button', {
      className: 'btn btn--primary btn--sm',
      text: 'Enregistrer les préférences',
      attrs: { type: 'button' }
    });
    applyBtn.addEventListener('click', () => {
      playUiTick();
      saveConsent({
        storage: modalStorageBox.checked,
        audio: modalAudioBox.checked
      });
      syncBannerVisibility();
      modalDialog.close();
    });

    const optionsBox = createEl('div', {
      className: 'rgpd-options',
      children: [
        createEl('label', {
          className: 'rgpd-option',
          children: [
            createEl('input', { attrs: { type: 'checkbox', checked: true, disabled: true } }),
            createEl('span', { text: 'Essentiel : sécurité CSP et navigation (toujours actif)' })
          ]
        }),
        createEl('label', {
          className: 'rgpd-option',
          children: [
            modalStorageBox,
            createEl('span', { text: 'Stockage local : mémoriser le coffre chiffré et les filtres' })
          ]
        }),
        createEl('label', {
          className: 'rgpd-option',
          children: [
            modalAudioBox,
            createEl('span', { text: 'Audio WebAudio : mémoriser l’état du synthétiseur sonore' })
          ]
        })
      ]
    });

    const frame = createEl('div', {
      className: 'modal-acts__frame',
      children: [
        createEl('header', {
          className: 'modal-acts__header',
          children: [
            createEl('div', {
              children: [
                createEl('span', { className: 'badge badge--vermillon', text: 'REGISTRE RGPD / CNIL' }),
                createEl('h2', {
                  className: 'modal-acts__title',
                  text: 'Confidentialité et droits des personnes',
                  attrs: { id: 'privacy-modal-title' }
                })
              ]
            }),
            closeBtn
          ]
        }),
        createEl('div', {
          className: 'modal-acts__body',
          children: [
            createEl('p', {
              className: 'act-panel__copy',
              text: 'Conformément aux recommandations CNIL, le refus est aussi simple que l’acceptation. Aucune donnée n’est transmise à des serveurs externes.'
            }),
            optionsBox,
            createEl('div', {
              className: 'action-row',
              children: [exportBtn, eraseBtn, applyBtn]
            }),
            statusMsg
          ]
        })
      ]
    });

    modalDialog.appendChild(frame);
  }

  function openModal() {
    renderPrivacyDialog();
    if (typeof modalDialog.showModal === 'function') {
      if (!modalDialog.open) modalDialog.showModal();
    } else {
      modalDialog.setAttribute('open', '');
    }
  }

  if (rejectBtn) {
    rejectBtn.addEventListener('click', () => {
      playUiTick();
      saveConsent({ storage: false, audio: false });
      syncBannerVisibility();
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      playUiTick();
      saveConsent({
        storage: storageCheck ? storageCheck.checked : false,
        audio: audioCheck ? audioCheck.checked : false
      });
      syncBannerVisibility();
    });
  }

  if (acceptBtn) {
    acceptBtn.addEventListener('click', () => {
      playUiTick();
      saveConsent({ storage: true, audio: true });
      syncBannerVisibility();
    });
  }

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      playUiTick();
      openModal();
    });
  }

  syncBannerVisibility();

  return { openModal };
}