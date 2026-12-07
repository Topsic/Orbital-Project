// js/ui/vault-view.js
import { createEl, clearElement } from '../core/security.js';
import {
  encryptVaultPayload,
  decryptVaultPayload,
  rotateVaultPassphrase,
  getLockoutStatus
} from '../core/crypto-vault.js';
import { readConsentedItem, writeConsentedItem } from '../core/privacy.js';
import { playUiTick } from '../core/audio.js';
import { CONCEPTS_POOL } from '../data/concepts.js';
import { createDiceD6Scene } from '../scenes/dice-d6-3d.js';

const VAULT_STORAGE_KEY = 'orbital_encrypted_vault_v1';
const DEFAULT_PASSPHRASE = 'ORBITAL-2026';

const CLAUDE_PROMPTS = [
  {
    title: 'Prompt 01 : Prototype mécanique déterministe',
    body: 'Agis en architecte moteur C++20/WebGL. Génère une boucle physique déterministe à pas fixe (120 Hz) sans allocation dynamique par frame, avec journalisation télémétrique JSON.'
  },
  {
    title: 'Prompt 02 : Audit sécurité & CSP stricte',
    body: 'Audite l’intégralité des fichiers ES Modules pour vérifier l’absence totale de innerHTML, eval, dépendances externes et valider la conformité Content-Security-Policy.'
  },
  {
    title: 'Prompt 03 : Synthèse sonore procédurale',
    body: 'Conçois un graphe Web Audio API générant des textures mécaniques (cliquetis, propulseurs, impacts amortis) sans aucun fichier MP3 ou WAV externe.'
  }
];

const CLAUDE_MD_SPEC = `# CLAUDE.md - Orbital Project Studio
- Architecture : ES Modules natifs, zéro dépendance npm ou CDN.
- Sécurité : CSP default-src 'self', construction DOM exclusivement via createEl().
- Esthétique : Palette Théâtre Carbone (#111215), Papier Chaud (#F4F1EA), Vermillon (#E6482E).
- Confidentialité : Aucune écriture localStorage avant consentement explicite RGPD.`;

const MCP_JSON_SPEC = `{
  "mcpServers": {
    "orbital-telemetry": {
      "command": "node",
      "args": ["./tools/mcp-telemetry-server.mjs"],
      "env": { "ORBITAL_MODE": "strict-offline" }
    }
  }
}`;

export function initVaultView({ onPublishConcept } = {}) {
  const lockScreen = document.getElementById('vault-lock-screen');
  const unlockForm = document.getElementById('vault-unlock-form');
  const passInput = document.getElementById('vault-passcode');
  const feedbackEl = document.getElementById('vault-feedback');
  const badgeEl = document.getElementById('vault-status-badge');
  const unlockedContainer = document.getElementById('vault-unlocked-screen');

  if (!lockScreen || !unlockForm || !unlockedContainer) {
    return { lock() {} };
  }

  clearElement(unlockedContainer);

  let currentEnvelope = null;
  let currentPassphrase = '';
  let vaultState = null;
  let diceScene = null;

  function createInitialVaultData() {
    return {
      activeFaces: CONCEPTS_POOL.slice(0, 6).map((c) => ({ ...c })),
      reservePool: CONCEPTS_POOL.slice(6).map((c) => ({ ...c })),
      validatedConcepts: [],
      selectedFaceIndex: 0
    };
  }

  async function ensureEnvelope() {
    if (currentEnvelope) return currentEnvelope;
    const saved = readConsentedItem('storage', VAULT_STORAGE_KEY, null);
    if (saved && saved.ciphertext && saved.iv && saved.salt) {
      currentEnvelope = saved;
      return currentEnvelope;
    }
    currentEnvelope = await encryptVaultPayload(createInitialVaultData(), DEFAULT_PASSPHRASE);
    writeConsentedItem('storage', VAULT_STORAGE_KEY, currentEnvelope);
    return currentEnvelope;
  }

  async function persistVaultState() {
    if (!vaultState || !currentPassphrase) return;
    currentEnvelope = await encryptVaultPayload(vaultState, currentPassphrase);
    writeConsentedItem('storage', VAULT_STORAGE_KEY, currentEnvelope);
  }

  function copyToClipboard(text, btnEl) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(() => {
        const prev = btnEl.textContent;
        btnEl.textContent = 'Copié';
        window.setTimeout(() => {
          btnEl.textContent = prev;
        }, 1400);
      }).catch(() => {});
    }
  }

  function lockVault() {
    if (diceScene && typeof diceScene.destroy === 'function') {
      diceScene.destroy();
      diceScene = null;
    }
    vaultState = null;
    currentPassphrase = '';
    clearElement(unlockedContainer);
    unlockedContainer.hidden = true;
    lockScreen.hidden = false;
    if (passInput) passInput.value = '';
    if (feedbackEl) feedbackEl.textContent = '';
    if (badgeEl) {
      badgeEl.textContent = 'Verrouillé';
      badgeEl.classList.remove('badge--vermillon');
    }
  }

  function renderUnlockedWorkspace() {
    clearElement(unlockedContainer);
    if (!vaultState) return;

    const topBar = createEl('div', {
      className: 'vault-toolbar',
      children: [
        createEl('p', {
          className: 'mono-caption',
          text: `SESSION CHIFFRÉE AES-GCM-256 | RÉSERVE : ${vaultState.reservePool.length} IDÉES`
        }),
        createEl('button', {
          className: 'btn btn--secondary btn--sm',
          text: 'Verrouiller le coffre',
          attrs: { type: 'button', id: 'btn-vault-lock-dynamic' }
        })
      ]
    });
    topBar.querySelector('button').addEventListener('click', () => {
      playUiTick();
      lockVault();
    });

    const diceCanvas = createEl('canvas', {
      attrs: { 'aria-label': 'Dé cubique 3D à 6 faces' }
    });
    diceCanvas.style.width = '180px';
    diceCanvas.style.height = '180px';
    diceCanvas.style.display = 'block';
    diceCanvas.style.marginInline = 'auto';

    const activeConceptBox = createEl('div', { className: 'act-metric' });
    const facesListEl = createEl('div', { className: 'vault-grid' });

    function refreshDiceFacesUI() {
      clearElement(activeConceptBox);
      clearElement(facesListEl);

      const currentFace = vaultState.activeFaces[vaultState.selectedFaceIndex] || vaultState.activeFaces[0];
      if (currentFace) {
        activeConceptBox.appendChild(
          createEl('span', {
            className: 'act-metric__label',
            text: `FACE ${vaultState.selectedFaceIndex + 1} TIRÉE (${currentFace.pillar})`
          })
        );
        activeConceptBox.appendChild(
          createEl('h4', { className: 'vault-item__title', text: `${currentFace.code} : ${currentFace.title}` })
        );
        activeConceptBox.appendChild(
          createEl('p', { className: 'vault-item__desc', text: currentFace.pitch })
        );

        const validateBtn = createEl('button', {
          className: 'btn btn--primary btn--sm',
          text: 'Valider & remplacer depuis la réserve',
          attrs: { type: 'button' }
        });
        validateBtn.addEventListener('click', async () => {
          playUiTick();
          vaultState.validatedConcepts.unshift({ ...currentFace, validatedAt: new Date().toISOString() });
          if (vaultState.reservePool.length > 0) {
            vaultState.activeFaces[vaultState.selectedFaceIndex] = vaultState.reservePool.shift();
          } else {
            vaultState.activeFaces[vaultState.selectedFaceIndex] = {
              id: `cnc-custom-${Date.now()}`,
              code: `IDEA-${vaultState.validatedConcepts.length + 21}`,
              title: 'Prototype Libre',
              pillar: 'Exploration',
              pitch: 'Emplacement disponible pour un nouveau concept d’atelier.'
            };
          }
          await persistVaultState();
          refreshDiceFacesUI();
          refreshPublishedSection();
        });

        const publishBtn = createEl('button', {
          className: 'btn btn--secondary btn--sm',
          text: 'Publier vers la Vitrine',
          attrs: { type: 'button' }
        });
        publishBtn.addEventListener('click', () => {
          playUiTick();
          if (typeof onPublishConcept === 'function') {
            onPublishConcept(currentFace);
            publishBtn.textContent = 'Publié en Vitrine';
            publishBtn.disabled = true;
          }
        });

        activeConceptBox.appendChild(
          createEl('div', { className: 'action-row', children: [validateBtn, publishBtn] })
        );
      }

      vaultState.activeFaces.forEach((face, idx) => {
        const isCurrent = idx === vaultState.selectedFaceIndex;
        const card = createEl('div', {
          className: 'act-metric',
          children: [
            createEl('span', { className: 'act-metric__label', text: `FACE ${idx + 1} / ${face.code}` }),
            createEl('strong', { text: face.title })
          ]
        });
        if (isCurrent) {
          card.style.borderColor = 'var(--color-vermillon)';
        }
        facesListEl.appendChild(card);
      });
    }

    const rollBtn = createEl('button', {
      className: 'btn btn--primary',
      text: 'Lancer le Dé D6 (6 concepts)',
      attrs: { type: 'button' }
    });
    rollBtn.addEventListener('click', () => {
      if (diceScene) {
        diceScene.roll();
      }
    });

    const dicePanel = createEl('section', {
      className: 'vault-card',
      children: [
        createEl('span', { className: 'badge badge--vermillon', text: 'GÉNÉRATEUR D6 / 21 CONCEPTS' }),
        createEl('h3', { className: 'vault-card__title', text: 'Tirage de concepts jouables' }),
        diceCanvas,
        createEl('div', { className: 'action-row', children: [rollBtn] }),
        activeConceptBox,
        facesListEl
      ]
    });
    dicePanel.style.display = 'flex';
    dicePanel.style.flexDirection = 'column';
    dicePanel.style.gap = '1rem';
    dicePanel.style.marginBottom = '1.5rem';

    diceScene = createDiceD6Scene(diceCanvas, {
      onRollComplete(faceValue) {
        vaultState.selectedFaceIndex = Math.max(0, Math.min(5, faceValue - 1));
        refreshDiceFacesUI();
      }
    });
    refreshDiceFacesUI();

    const titleField = createEl('input', {
      className: 'form-input',
      attrs: { type: 'text', placeholder: 'Titre du concept', required: true }
    });
    const pillarField = createEl('input', {
      className: 'form-input',
      attrs: { type: 'text', placeholder: 'Pilier mécanique (ex: Physique orbitale)', required: true }
    });
    const pitchField = createEl('input', {
      className: 'form-input',
      attrs: { type: 'text', placeholder: 'Pitch court en une phrase', required: true }
    });
    const addConceptSubmit = createEl('button', {
      className: 'btn btn--primary btn--sm',
      text: 'Ajouter à la réserve',
      attrs: { type: 'submit' }
    });
    const addForm = createEl('form', {
      className: 'vault-form__row',
      children: [titleField, pillarField, pitchField, addConceptSubmit]
    });

    const validatedListEl = createEl('div', { className: 'vault-grid' });
    function refreshPublishedSection() {
      clearElement(validatedListEl);
      for (const item of vaultState.validatedConcepts) {
        const pubBtn = createEl('button', {
          className: 'btn btn--secondary btn--sm',
          text: 'Publier en Vitrine',
          attrs: { type: 'button' }
        });
        pubBtn.addEventListener('click', () => {
          playUiTick();
          if (typeof onPublishConcept === 'function') {
            onPublishConcept(item);
            pubBtn.textContent = 'Publié';
            pubBtn.disabled = true;
          }
        });

        validatedListEl.appendChild(
          createEl('div', {
            className: 'act-metric',
            children: [
              createEl('span', { className: 'act-metric__label', text: `${item.code} (${item.pillar})` }),
              createEl('h4', { className: 'vault-item__title', text: item.title }),
              createEl('p', { className: 'vault-item__desc', text: item.pitch }),
              pubBtn
            ]
          })
        );
      }
    }

    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = titleField.value.trim();
      const p = pillarField.value.trim();
      const d = pitchField.value.trim();
      if (!t || !p || !d) return;
      playUiTick();
      const nextConcept = {
        id: `cnc-user-${Date.now()}`,
        code: `IDEA-${22 + vaultState.reservePool.length + vaultState.validatedConcepts.length}`,
        title: t,
        pillar: p,
        pitch: d
      };
      vaultState.reservePool.unshift(nextConcept);
      titleField.value = '';
      pillarField.value = '';
      pitchField.value = '';
      await persistVaultState();
      refreshDiceFacesUI();
    });

    refreshPublishedSection();

    const conceptCreatorPanel = createEl('section', {
      className: 'vault-card',
      children: [
        createEl('h3', { className: 'vault-card__title', text: 'Ajouter un concept & publier' }),
        addForm,
        validatedListEl
      ]
    });
    conceptCreatorPanel.style.marginBottom = '1.5rem';

    const promptsGrid = createEl('div', { className: 'vault-grid' });
    for (const pr of CLAUDE_PROMPTS) {
      const copyBtn = createEl('button', {
        className: 'btn btn--utility btn--sm',
        text: 'Copier le prompt',
        attrs: { type: 'button' }
      });
      copyBtn.addEventListener('click', () => {
        playUiTick();
        copyToClipboard(pr.body, copyBtn);
      });
      promptsGrid.appendChild(
        createEl('article', {
          className: 'vault-item',
          children: [
            createEl('div', {
              className: 'vault-item__header',
              children: [createEl('h4', { className: 'vault-item__title', text: pr.title }), copyBtn]
            }),
            createEl('p', { className: 'vault-item__desc', text: pr.body })
          ]
        })
      );
    }

    const createConfigCard = (filename, content) => {
      const copyBtn = createEl('button', {
        className: 'btn btn--utility btn--sm',
        text: `Copier ${filename}`,
        attrs: { type: 'button' }
      });
      copyBtn.addEventListener('click', () => {
        playUiTick();
        copyToClipboard(content, copyBtn);
      });
      const pre = createEl('pre', {
        children: [createEl('code', { text: content })]
      });
      pre.style.margin = '0';
      pre.style.padding = '0.75rem';
      pre.style.backgroundColor = 'var(--color-carbone)';
      pre.style.border = '1px solid var(--border-subtle)';
      pre.style.borderRadius = '4px';
      pre.style.fontFamily = 'var(--font-mono)';
      pre.style.fontSize = '0.78rem';
      pre.style.overflowX = 'auto';

      return createEl('article', {
        className: 'vault-item',
        children: [
          createEl('div', {
            className: 'vault-item__header',
            children: [createEl('h4', { className: 'vault-item__title', text: filename }), copyBtn]
          }),
          pre
        ]
      });
    };

    const configsGrid = createEl('div', {
      className: 'vault-grid',
      children: [
        createConfigCard('CLAUDE.md', CLAUDE_MD_SPEC),
        createConfigCard('.mcp.json', MCP_JSON_SPEC)
      ]
    });
    configsGrid.style.marginTop = '1.5rem';
    configsGrid.style.marginBottom = '1.5rem';

    const newPassInput = createEl('input', {
      className: 'form-input',
      attrs: { type: 'password', placeholder: 'Nouvelle clé (6 caractères min.)', autocomplete: 'new-password', required: true }
    });
    const rotateBtn = createEl('button', {
      className: 'btn btn--primary btn--sm',
      text: 'Changer le mot de passe',
      attrs: { type: 'submit' }
    });
    const rotateStatus = createEl('p', { className: 'form-feedback', attrs: { role: 'status' } });
    const rotateForm = createEl('form', {
      className: 'vault-form__row',
      children: [newPassInput, rotateBtn]
    });
    rotateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nextPass = newPassInput.value.trim();
      try {
        currentEnvelope = await rotateVaultPassphrase(currentEnvelope, currentPassphrase, nextPass);
        currentPassphrase = nextPass;
        writeConsentedItem('storage', VAULT_STORAGE_KEY, currentEnvelope);
        newPassInput.value = '';
        rotateStatus.textContent = 'Clé AES-GCM mise à jour (300 000 itérations PBKDF2).';
      } catch (err) {
        rotateStatus.textContent = err.message;
      }
    });

    const securityPanel = createEl('section', {
      className: 'vault-card',
      children: [
        createEl('h3', { className: 'vault-card__title', text: 'Rotation de la clé maîtresse' }),
        rotateForm,
        rotateStatus
      ]
    });

    unlockedContainer.appendChild(topBar);
    unlockedContainer.appendChild(dicePanel);
    unlockedContainer.appendChild(conceptCreatorPanel);
    unlockedContainer.appendChild(promptsGrid);
    unlockedContainer.appendChild(configsGrid);
    unlockedContainer.appendChild(securityPanel);
  }

  unlockForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const lockStatus = getLockoutStatus();
    if (lockStatus.lockedOut) {
      if (feedbackEl) {
        feedbackEl.textContent = `Accès suspendu pendant ${lockStatus.remainingSeconds} s.`;
      }
      return;
    }

    const candidate = passInput ? passInput.value.trim() : '';
    if (!candidate) return;

    if (feedbackEl) {
      feedbackEl.textContent = 'Dérivation PBKDF2-SHA256 en cours...';
    }

    try {
      const envelope = await ensureEnvelope();
      const decrypted = await decryptVaultPayload(envelope, candidate);
      if (!decrypted) {
        throw new Error('Contenu du coffre corrompu.');
      }
      playUiTick();
      currentPassphrase = candidate;
      vaultState = decrypted;
      lockScreen.hidden = true;
      unlockedContainer.hidden = false;
      if (badgeEl) {
        badgeEl.textContent = 'Déverrouillé';
        badgeEl.classList.add('badge--vermillon');
      }
      renderUnlockedWorkspace();
    } catch (err) {
      if (feedbackEl) {
        feedbackEl.textContent = err.message;
      }
    }
  });

  return {
    lock: lockVault
  };
}