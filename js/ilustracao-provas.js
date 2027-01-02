// ========================================================================
// 🎨 ILUSTRAÇÃO PROVAS — Injeta botão "Ilustrar" nas questões automaticamente
// Guardião: Chat parceiro OMR · Contrato: prefixo ilp_; não toca provas.js
// ========================================================================
(function() {
  'use strict';
  if (window.__ilp_ativo) return;
  window.__ilp_ativo = true;

  // Aguarda o motor carregar
  function esperarMotor(callback) {
    if (window.OMRIlustracao) {
      callback();
    } else {
      setTimeout(() => esperarMotor(callback), 500);
    }
  }

  esperarMotor(() => {
    console.log('🎨 [ILP] Motor carregado, iniciando injeção...');
    
    // Observer: monitora quando questões são adicionadas à view-provas
    const viewProvas = document.getElementById('view-provas');
    if (!viewProvas) {
      console.warn('⚠️ [ILP] view-provas não encontrada');
      return;
    }

    const observer = new MutationObserver(() => {
      injetarBotoesIlustrar();
    });

    observer.observe(viewProvas, { childList: true, subtree: true });

    // Injeta imediatamente (caso questões já estejam na tela)
    setTimeout(injetarBotoesIlustrar, 1000);
    setTimeout(injetarBotoesIlustrar, 3000);
  });

  function injetarBotoesIlustrar() {
    // Procura cards de questões (ajuste o seletor conforme seu HTML)
    const questoes = document.querySelectorAll('.questao-card, .question-item, [data-questao]');
    
    questoes.forEach((questao, index) => {
      // Verifica se já tem o botão (evita duplicata)
      if (questao.querySelector('.ilp-btn-ilustrar')) return;

      // Cria o botão
      const btn = document.createElement('button');
      btn.className = 'ilp-btn-ilustrar';
      btn.innerHTML = '🎨 Ilustrar';
      btn.style.cssText = `
        margin-top: 8px;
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

      // Adiciona o botão no card da questão
      questao.appendChild(btn);
    });
  }

  function abrirModalIlustracao(questaoIndex, questaoElement) {
    // Cria o modal dinamicamente
    let modal = document.getElementById('ilp-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ilp-modal';
      modal.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 100001;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(15,23,42,.6);
        padding: 16px;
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

        // Atualiza preview
        atualizarPreview();
        
        // Liga eventos dos inputs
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

    // Insere o SVG no enunciado da questão
    const enunciado = questaoElement.querySelector('.questao-enunciado, .enunciado, [data-enunciado]');
    if (enunciado) {
      enunciado.innerHTML += `<div style="margin-top:12px;text-align:center;">${svg}</div>`;
      document.getElementById('ilp-modal').style.display = 'none';
      alert('🎨 Ilustração inserida!');
    } else {
      alert('Não encontrei o enunciado da questão!');
    }
  }

  console.log('🎨 [ILP] Script de injeção ativo!');
})();