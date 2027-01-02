// ========================================================================
// 🎨 ILUSTRAÇÃO PROVAS v2 — Injeta botão "Ilustrar" nas questões
// Guardião: Chat parceiro OMR · Contrato: prefixo ilp_; não toca provas.js
// ========================================================================
(function() {
  'use strict';
  if (window.__ilp_ativo) return;
  window.__ilp_ativo = true;

  // Aguarda o motor carregar
  function esperarMotor(callback) {
    if (window.OMRIlustracao) { callback(); }
    else { setTimeout(() => esperarMotor(callback), 500); }
  }

  esperarMotor(() => {
    console.log('🎨 [ILP v2] Motor carregado, iniciando injeção...');
    
    const viewProvas = document.getElementById('view-provas');
    if (!viewProvas) {
      console.warn('⚠️ [ILP v2] view-provas não encontrada');
      return;
    }

    // Observer: monitora quando questões são adicionadas
    const observer = new MutationObserver(() => { injetarBotoesIlustrar(); });
    observer.observe(viewProvas, { childList: true, subtree: true });

    // Injeta imediatamente
    setTimeout(injetarBotoesIlustrar, 1000);
    setTimeout(injetarBotoesIlustrar, 3000);
  });

  function injetarBotoesIlustrar() {
    // Procura cards de questões (múltiplos seletores)
    const questoes = document.querySelectorAll(
      '.questao-card, .question-item, [data-questao], .questao, .item-questao, .questao-container'
    );
    
    questoes.forEach((questao, index) => {
      // Evita duplicata
      if (questao.querySelector('.ilp-btn-ilustrar')) return;

      // Cria o botão
      const btn = document.createElement('button');
      btn.className = 'ilp-btn-ilustrar';
      btn.innerHTML = '🎨 Ilustrar';
      btn.style.cssText = `
        margin-top: 8px; margin-left: 8px;
        padding: 6px 12px;
        background: #6366f1;
        color: white;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      `;
      btn.onclick = () => abrirModalIlustracao(index, questao);

      // Tenta anexar ao lado do enunciado, senão no final do card
      const enunciado = acharEnunciado(questao);
      if (enunciado) {
        enunciado.insertAdjacentElement('afterend', btn);
      } else {
        questao.appendChild(btn);
      }
    });
  }

  // 🔍 Tenta vários seletores para achar o enunciado
  function acharEnunciado(questao) {
    const seletores = [
      '.questao-enunciado', '.enunciado', '[data-enunciado]',
      '.questao-texto', '.texto-questao', '.enunciado-texto',
      'textarea[name*="enunciado"]', 'textarea.enunciado',
      '.questao-body', '.questao-conteudo'
    ];
    for (const sel of seletores) {
      const el = questao.querySelector(sel);
      if (el) return el;
    }
    // Fallback: primeiro textarea ou div com texto longo
    const textarea = questao.querySelector('textarea');
    if (textarea) return textarea;
    const divs = questao.querySelectorAll('div, p, span');
    for (const d of divs) {
      if (d.textContent.length > 20 && d.children.length === 0) return d;
    }
    return null;
  }

  function abrirModalIlustracao(questaoIndex, questaoElement) {
    let modal = document.getElementById('ilp-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ilp-modal';
      modal.style.cssText = `
        position: fixed; inset: 0; z-index: 100001;
        display: none; align-items: center; justify-content: center;
        background: rgba(15,23,42,.6); padding: 16px;
      `;
      modal.innerHTML = `
        <div style="background:#fff;width:min(600px,95vw);max-height:90vh;overflow:auto;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.4);padding:20px;color:#1e293b;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <div style="font-size:16px;font-weight:700;color:#1e293b;">🎨 Ilustrar Questão</div>
            <button id="ilp-fechar" style="background:#f1f5f9;border:none;width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:16px;color:#64748b;">✕</button>
          </div>
          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:12px;font-weight:600;color:#475569;margin:0 0 4px;">Tipo de ilustração</label>
            <select id="ilp-select-tipo" style="width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;font-size:14px;background:#fff;color:#1e293b;font-family:inherit;"></select>
          </div>
          <div id="ilp-campos" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;"></div>
          <div id="ilp-preview" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;text-align:center;min-height:120px;display:flex;align-items:center;justify-content:center;margin-bottom:12px;">
            <span style="color:#94a3b8;font-size:13px;">Selecione um tipo para ver o preview</span>
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button id="ilp-cancelar" style="padding:9px 18px;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;background:#f1f5f9;color:#475569;">Cancelar</button>
            <button id="ilp-inserir" style="padding:9px 18px;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;background:#6366f1;color:#fff;">✅ Inserir na questão</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      // Eventos
      document.getElementById('ilp-fechar').onclick = () => modal.style.display = 'none';
      document.getElementById('ilp-cancelar').onclick = () => modal.style.display = 'none';
      document.getElementById('ilp-inserir').onclick = () => inserirIlustracao(questaoIndex, questaoElement);
      modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

      // Preenche o select
      const select = document.getElementById('ilp-select-tipo');
      const tipos = window.OMRIlustracao.getTipos();
      select.innerHTML = tipos.map(t => `<option value="${t.id}">${t.label}</option>`).join('');
      
      select.onchange = () => {
        const tipo = select.value;
        const campos = window.OMRIlustracao.getCampos(tipo);
        const container = document.getElementById('ilp-campos');
        container.innerHTML = campos.map(c => `
          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:#475569;margin:0 0 4px;">${c.l}</label>
            <input type="${c.t === 'number' ? 'number' : 'text'}" id="ilp-param-${c.k}" value="${c.def || ''}" min="${c.min || 0}" max="${c.max || 99}" step="${c.step || 1}" style="width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;font-size:14px;background:#fff;color:#1e293b;font-family:inherit;">
          </div>
        `).join('');

        atualizarPreview();
        
        campos.forEach(c => {
          const input = document.getElementById(`ilp-param-${c.k}`);
          if (input) input.oninput = atualizarPreview;
        });
      };

      // Dispara change inicial
      select.dispatchEvent(new Event('change'));
    }

    modal.style.display = 'flex';
  }

  function atualizarPreview() {
    const tipo = document.getElementById('ilp-select-tipo').value;
    const params = {};
    const campos = window.OMRIlustracao.getCampos(tipo);
    campos.forEach(c => {
      const input = document.getElementById(`ilp-param-${c.k}`);
      if (input) params[c.k] = c.t === 'number' ? parseFloat(input.value) || 0 : input.value;
    });
    const svg = window.OMRIlustracao.renderizar(tipo, params, false);
    document.getElementById('ilp-preview').innerHTML = svg || '<span style="color:#94a3b8;font-size:13px;">Preview indisponível</span>';
  }

  function inserirIlustracao(questaoIndex, questaoElement) {
    const tipo = document.getElementById('ilp-select-tipo').value;
    if (!tipo || tipo === 'none') {
      alert('Selecione um tipo de ilustração!');
      return;
    }
    const params = {};
    const campos = window.OMRIlustracao.getCampos(tipo);
    campos.forEach(c => {
      const input = document.getElementById(`ilp-param-${c.k}`);
      if (input) params[c.k] = c.t === 'number' ? parseFloat(input.value) || 0 : input.value;
    });
    const svg = window.OMRIlustracao.renderizar(tipo, params, false);
    if (!svg) {
      alert('Erro ao gerar SVG!');
      return;
    }

    // 🔍 Tenta achar o enunciado de novo (agora com mais seletores)
    const enunciado = acharEnunciado(questaoElement);
    
    if (enunciado) {
      // Se for textarea/input, insere o SVG como texto HTML ao lado
      if (enunciado.tagName === 'TEXTAREA' || enunciado.tagName === 'INPUT') {
        // Cria um container visual ao lado
        const container = document.createElement('div');
        container.className = 'ilp-ilustracao-container';
        container.innerHTML = `<div style="margin-top:10px;text-align:center;"><strong>🎨 Ilustração:</strong><br>${svg}</div>`;
        enunciado.insertAdjacentElement('afterend', container);
      } else {
        // Se for div/span, adiciona o SVG dentro
        const container = document.createElement('div');
        container.className = 'ilp-ilustracao-container';
        container.style.cssText = 'margin-top:12px;text-align:center;';
        container.innerHTML = svg;
        enunciado.appendChild(container);
      }
      document.getElementById('ilp-modal').style.display = 'none';
      alert('🎨 Ilustração inserida!');
    } else {
      // 🆕 FALLBACK: mostra o SVG num alert para o professor copiar
      const copia = document.createElement('div');
      copia.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:white;padding:20px;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.5);z-index:100002;max-width:500px;';
      copia.innerHTML = `
        <h3 style="margin:0 0 10px 0;">🎨 Ilustração pronta!</h3>
        <p style="font-size:13px;color:#64748b;">Não encontrei o campo de enunciado automaticamente. Você pode:</p>
        <ol style="font-size:13px;color:#475569;">
          <li>Copiar o SVG abaixo e colar no enunciado manualmente</li>
          <li>Me mandar o nome da classe do enunciado no seu provas.js para eu corrigir</li>
        </ol>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin:10px 0;text-align:center;">${svg}</div>
        <textarea style="width:100%;height:80px;font-size:11px;font-family:monospace;" readonly>${svg}</textarea>
        <div style="display:flex;gap:10px;margin-top:10px;justify-content:flex-end;">
          <button id="ilp-copiar-svg" style="padding:8px 16px;background:#6366f1;color:white;border:none;border-radius:6px;cursor:pointer;">📋 Copiar SVG</button>
          <button id="ilp-fechar-fallback" style="padding:8px 16px;background:#f1f5f9;color:#475569;border:none;border-radius:6px;cursor:pointer;">Fechar</button>
        </div>
      `;
      document.body.appendChild(copia);
      document.getElementById('ilp-fechar-fallback').onclick = () => copia.remove();
      document.getElementById('ilp-copiar-svg').onclick = () => {
        navigator.clipboard.writeText(svg).then(() => alert('📋 SVG copiado!'));
      };
      document.getElementById('ilp-modal').style.display = 'none';
    }
  }

  console.log('🎨 [ILP v2] Script de injeção ativo!');
})();