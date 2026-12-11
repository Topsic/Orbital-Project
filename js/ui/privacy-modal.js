// atelier-orbital/js/ui/privacy-modal.js
import { createEl, clearElement } from '../core/security.js';
import {
  getConsent,
  saveConsent,
  exportPersonalDataArt20,
  erasePersonalDataArt17
} from '../core/privacy.js';
import { playUiTick } from '../core/audio.js';
import { SITE_INFO } from '../data/site-info.js';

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
    // Rien n'est coché d'avance : le consentement doit être un geste volontaire.
    if (storageCheck) storageCheck.checked = state.decided ? state.storage : false;
    if (audioCheck) audioCheck.checked = state.decided ? state.audio : false;
    bannerEl.hidden = Boolean(state.decided);
  }

  const para = (text) => createEl('p', { className: 'act-panel__copy', text });
  const heading = (text) => createEl('h3', { className: 'privacy-section__title', text });
  const list = (items) => createEl('ul', { className: 'privacy-list', children: items.map((t) => createEl('li', { text: t })) });
  const link = (href, text) => createEl('a', { text, attrs: { href, target: '_blank', rel: 'noopener noreferrer' } });

  function buildPrivacySection() {
    return createEl('section', { className: 'privacy-section', attrs: { id: 'privacy-section-privacy' }, children: [
      heading('Politique de confidentialité'),
      para(`Responsable : ${SITE_INFO.publisher}. Ce site n’utilise aucun cookie publicitaire, aucun outil de mesure d’audience et ne vend aucune donnée.`),
      heading('Où sont les données ?'),
      list([
        'Les projets, leurs textes et leurs images sont stockés dans la base de données Supabase du site, et non dans votre navigateur.',
        'Seul l’administrateur se connecte : son e-mail et sa session de connexion sont gérés par Supabase. Les visiteurs n’ont pas de compte.',
        'Dans votre navigateur (localStorage) : votre choix de confidentialité et le thème (nécessaires), puis, seulement si vous l’acceptez, les filtres, les brouillons hors-ligne, les idées favorites, vos succès et la préférence audio.'
      ]),
      heading('Services tiers contactés'),
      list(SITE_INFO.thirdParties.map((t) => `${t.name} : ${t.purpose} (${t.data}).`)),
      heading('Vos droits'),
      para('Vous pouvez à tout moment modifier vos choix, exporter (article 20 du RGPD) ou effacer (article 17) les données gardées par ce navigateur avec les boutons ci-dessous. '
        + (SITE_INFO.contact ? `Pour toute autre demande : ${SITE_INFO.contact}. ` : '')
        + 'Vous pouvez aussi déposer une réclamation auprès de la CNIL (cnil.fr).'),
      para(`Dernière mise à jour : ${SITE_INFO.updatedAt}.`)
    ] });
  }

  function buildLegalSection() {
    const host = SITE_INFO.host;
    const db = SITE_INFO.database;
    return createEl('section', { className: 'privacy-section', attrs: { id: 'privacy-section-legal' }, children: [
      heading('Mentions légales'),
      list([
        `Site : ${SITE_INFO.name}. ${SITE_INFO.nature}`,
        `Éditeur : ${SITE_INFO.publisher}.`,
        SITE_INFO.contact ? `Contact : ${SITE_INFO.contact}.` : 'Contact : via le dépôt GitHub du projet.',
        `Hébergement du site : ${host.name}, ${host.address}.`,
        `Base de données et fichiers : ${db.name}${db.address ? `, ${db.address}.` : ''}`
      ]),
      createEl('p', { className: 'act-panel__copy', children: [link(host.url, 'GitHub Pages'), createEl('span', { text: ' · ' }), link(db.url, 'Supabase')] }),
      para('Les contenus (textes, images, modèles 3D) appartiennent à leur auteur, sauf mention contraire. Toute reproduction sans autorisation est interdite.')
    ] });
  }

  function renderPrivacyDialog(focusSection = 'prefs') {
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
        : 'Aucun choix enregistré pour l’instant : rien d’optionnel n’est mémorisé.'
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
      statusMsg.textContent = 'Toutes les données gardées par ce navigateur ont été effacées (article 17).';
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
            createEl('span', { text: 'Nécessaire : votre choix de confidentialité, le thème et, pour l’administrateur, la session de connexion (toujours actif)' })
          ]
        }),
        createEl('label', {
          className: 'rgpd-option',
          children: [
            modalStorageBox,
            createEl('span', { text: 'Mémoire du navigateur : filtres, succès, idées favorites et brouillons hors-ligne du Coffre' })
          ]
        }),
        createEl('label', {
          className: 'rgpd-option',
          children: [
            modalAudioBox,
            createEl('span', { text: 'Audio : mémoriser si le son est activé' })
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
                createEl('span', { className: 'badge badge--vermillon', text: 'RGPD · CNIL' }),
                createEl('h2', {
                  className: 'modal-acts__title',
                  text: 'Confidentialité et mentions légales',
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
            createEl('section', { className: 'privacy-section', attrs: { id: 'privacy-section-prefs' }, children: [
              heading('Vos préférences'),
              para('Refuser est aussi simple qu’accepter, et ne vous empêche pas d’utiliser le site.'),
              optionsBox,
              createEl('div', {
                className: 'action-row',
                children: [exportBtn, eraseBtn, applyBtn]
              }),
              statusMsg
            ] }),
            buildPrivacySection(),
            buildLegalSection()
          ]
        })
      ]
    });

    modalDialog.appendChild(frame);
    return focusSection;
  }

  function openModal(section = 'prefs') {
    renderPrivacyDialog(section);
    if (typeof modalDialog.showModal === 'function') {
      if (!modalDialog.open) modalDialog.showModal();
    } else {
      modalDialog.setAttribute('open', '');
    }
    const target = modalDialog.querySelector(`#privacy-section-${section}`);
    if (target && section !== 'prefs') target.scrollIntoView({ block: 'start' });
  }

  document.querySelectorAll('[data-privacy-open]').forEach((btn) => {
    btn.addEventListener('click', () => { playUiTick(); openModal(btn.dataset.privacyOpen); });
  });
  const detailsBtn = document.getElementById('btn-rgpd-details');
  if (detailsBtn) detailsBtn.addEventListener('click', () => { playUiTick(); openModal('privacy'); });
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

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