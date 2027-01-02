// ========================================================================
// 🎨 ILUSTRAÇÃO PROVAS v4 — COM DEBUG DETECTIVE
// ========================================================================
(function() {
  'use strict';
  if (window.__ilp_ativo) return;
  window.__ilp_ativo = true;

  function esperarMotor(callback) {
    if (window.OMRIlustracao) { callback(); }
    else { setTimeout(() => esperarMotor(callback), 500); }
  }

  esperarMotor(() => {
    console.log('🎨 [ILP v4] Motor carregado, iniciando injeção...');
    const viewProvas = document.getElementById('view-provas');
    if (!viewProvas) { console.warn('⚠️ view-provas não encontrada'); return; }

    const observer = new MutationObserver(() => { injetarBotoesIlustrar(); });
    observer.observe(viewProvas, { childList: true, subtree: true });
    setTimeout(injetarBotoesIlustrar, 1000);
    setTimeout(injetarBotoesIlustrar, 3000);
  });

  function injetarBotoesIlustrar() {
    const questoes = document.querySelectorAll('.questao-card, .question-item, [data-questao], .questao, .item-questao, .questao-container, .mb-3, .form-group');
    questoes.forEach((questao, index) => {
      if (questao.querySelector('.ilp-btn-ilustrar')) return;
      const btn = document.createElement('button');
      btn.className = 'ilp-btn-ilustrar';
      btn.innerHTML = '🎨 Ilustrar';
      btn.style.cssText = 'margin: 8px 0; padding: 6px 12px; background: #6366f1; color: white; border: none; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer;';
      btn.onclick = () => abrirModalIlustracao(index, questao);
      
      const enunciado = acharEnunciado(questao);
      if (enunciado) { enunciado.insertAdjacentElement('afterend', btn); } 
      else { questao.appendChild(btn); }
    });
  }

  function acharEnunciado(questao) {
    console.log('🔍 [DEBUG] Procurando enunciado em:', questao);
    const seletores = [
      '.questao-enunciado', '.enunciado', '[data-enunciado]',
      '.questao-texto', '.texto-questao', '.enunciado-texto',
      'textarea[name*="enunciado"]', 'textarea.enunciado', 'textarea',
      '.questao-body', '.questao-conteudo', 'input[type="text"]'
    ];
    for (const sel of seletores) {
      const el = questao.querySelector(sel);
      if (el) { console.log('✅ [DEBUG] Encontrou com seletor:', sel, el); return el; }
    }
    const inputs = questao.querySelectorAll('textarea, input[type="text"]');
    if (inputs.length > 0) { console.log('✅ [DEBUG] Encontrou via fallback (input/textarea):', inputs[0]); return inputs[0]; }
    console.warn('❌ [DEBUG] Não encontrou enunciado em:', questao);
    return null;
  }

  function abrirModalIlustracao(questaoIndex, questaoElement) {
    console.log('🚀 [DEBUG] abrirModalIlustracao chamado!', questaoIndex);
    let modal = document.getElementById('ilp-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ilp-modal';
      modal.style.cssText = 'position: fixed; inset: 0; z-index: 100001; display: none; align-items: center; justify-content: center; background: rgba(15,23,42,.6); padding: 16px;';
      modal.innerHTML = `
        <div style="background:#fff;width:min(600px,95vw);max-height:90vh;overflow:auto;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.4);padding:20px;color:#1e293b;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <div style="font-size:16px;font-weight:700;">🎨 Ilustrar Questão</div>
            <button id="ilp-fechar" style="background:#f1f5f9;border:none;width:32px;height:32px;border-radius:8px;cursor:pointer;">✕</button>
          </div>
          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:12px;font-weight:600;margin:0 0 4px;">Tipo</label>
            <select id="ilp-select-tipo" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin:0 0 4px;">🎨 Cor</label>
              <select id="ilp-select-cor" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
                <option value="colorido">🌈 Colorido</option><option value="pb">⚫ P&B</option><option value="sepia">🟤 Sépia</option><option value="azul">🔵 Azul</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin:0 0 4px;">📏 Tamanho: <span id="ilp-tamanho-val">200</span>px</label>
              <input type="range" id="ilp-slider-tamanho" min="100" max="400" value="200" step="10" style="width:100%;">
            </div>
          </div>
          <div id="ilp-campos" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;"></div>
          <div id="ilp-preview" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;text-align:center;min-height:120px;display:flex;align-items:center;justify-content:center;margin-bottom:12px;"></div>
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button id="ilp-cancelar" style="padding:9px 18px;border:none;border-radius:8px;background:#f1f5f9;cursor:pointer;">Cancelar</button>
            <button id="ilp-inserir" style="padding:9px 18px;border:none;border-radius:8px;background:#6366f1;color:#fff;cursor:pointer;">✅ Inserir</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
      document.getElementById('ilp-fechar').onclick = () => modal.style.display = 'none';
      document.getElementById('ilp-cancelar').onclick = () => modal.style.display = 'none';
      document.getElementById('ilp-inserir').onclick = () => inserirIlustracao(questaoIndex, questaoElement);
      modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

      document.getElementById('ilp-slider-tamanho').oninput = function() {
        document.getElementById('ilp-tamanho-val').textContent = this.value;
        atualizarPreview();
      };

      const select = document.getElementById('ilp-select-tipo');
      select.innerHTML = window.OMRIlustracao.getTipos().map(t => `<option value="${t.id}">${t.label}</option>`).join('');
      select.onchange = () => {
        const tipo = select.value;
        const campos = window.OMRIlustracao.getCampos(tipo);
        document.getElementById('ilp-campos').innerHTML = campos.map(c => {
          const min = (c.k === 'a' && tipo === 'reta') ? -20 : (c.min || 0);
          return `<div><label style="display:block;font-size:12px;font-weight:600;margin:0 0 4px;">${c.l}</label>
          <input type="${c.t === 'number' ? 'number' : 'text'}" id="ilp-param-${c.k}" value="${c.def || ''}" min="${min}" max="${c.max || 99}" step="${c.step || 1}" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></div>`;
        }).join('');
        atualizarPreview();
        campos.forEach(c => {
          const input = document.getElementById(`ilp-param-${c.k}`);
          if (input) input.oninput = atualizarPreview;
        });
      };
      document.getElementById('ilp-select-cor').onchange = atualizarPreview;
      select.dispatchEvent(new Event('change'));
    }
    modal.style.display = 'flex';
  }

  function atualizarPreview() {
    const tipo = document.getElementById('ilp-select-tipo').value;
    const cor = document.getElementById('ilp-select-cor').value;
    const tamanho = parseInt(document.getElementById('ilp-slider-tamanho').value);
    const params = {};
    window.OMRIlustracao.getCampos(tipo).forEach(c => {
      const input = document.getElementById(`ilp-param-${c.k}`);
      if (input) params[c.k] = c.t === 'number' ? parseFloat(input.value) || 0 : input.value;
    });
    const pb = (cor === 'pb');
    const svg = window.OMRIlustracao.renderizar(tipo, params, pb);
    let filtro = cor === 'sepia' ? 'filter:sepia(0.7);' : (cor === 'azul' ? 'filter:hue-rotate(180deg) saturate(0.5);' : '');
    document.getElementById('ilp-preview').innerHTML = svg ? `<div style="max-width:${tamanho}px;margin:0 auto;${filtro}">${svg}</div>` : '<span style="color:#94a3b8;">Selecione um tipo</span>';
  }

  function inserirIlustracao(questaoIndex, questaoElement) {
    console.log('🚀 [DEBUG] inserirIlustracao chamada!');
    const tipo = document.getElementById('ilp-select-tipo').value;
    const cor = document.getElementById('ilp-select-cor').value;
    const tamanho = parseInt(document.getElementById('ilp-slider-tamanho').value);
    
    if (!tipo || tipo === 'none') { alert('Selecione um tipo!'); return; }
    
    const params = {};
    window.OMRIlustracao.getCampos(tipo).forEach(c => {
      const input = document.getElementById(`ilp-param-${c.k}`);
      if (input) params[c.k] = c.t === 'number' ? parseFloat(input.value) || 0 : input.value;
    });
    
    const svg = window.OMRIlustracao.renderizar(tipo, params, cor === 'pb');
    if (!svg) { alert('Erro ao gerar SVG!'); return; }

    const enunciado = acharEnunciado(questaoElement);
    console.log('🎯 [DEBUG] Resultado de acharEnunciado:', enunciado);

    if (enunciado) {
      let filtro = cor === 'sepia' ? 'filter:sepia(0.7);' : (cor === 'azul' ? 'filter:hue-rotate(180deg) saturate(0.5);' : '');
      
      // 1. Se for um campo de texto (textarea/input), INSERE O CÓDIGO NO TEXTO para ser salvo
      if (enunciado.tagName === 'TEXTAREA' || enunciado.tagName === 'INPUT') {
        const marcadorInicio = '\n<!-- ILUSTRAÇÃO INÍCIO -->\n';
        const marcadorFim = '\n<!-- ILUSTRAÇÃO FIM -->\n';
        const novoTexto = enunciado.value + marcadorInicio + svg + marcadorFim;
        
        // Atualiza o valor do campo (isso aciona o onchange e salva no sistema do Jonas)
        enunciado.value = novoTexto;
        enunciado.dispatchEvent(new Event('input', { bubbles: true }));
        enunciado.dispatchEvent(new Event('change', { bubbles: true }));
        
        // 2. Cria um preview visual logo abaixo para o professor ver
        const previewContainer = document.createElement('div');
        previewContainer.className = 'ilp-preview-visual';
        previewContainer.style.cssText = `margin-top:8px; text-align:center; padding:10px; background:#f0fdf4; border:1px dashed #16a34a; border-radius:8px; ${filtro}`;
        previewContainer.innerHTML = `<div style="max-width:${tamanho}px; margin:0 auto;">${svg}</div><div style="font-size:11px; color:#16a34a; margin-top:4px;">✅ Ilustração adicionada ao texto e visível na impressão!</div>`;
        
        // Remove preview anterior se existir
        const previewAnterior = questaoElement.querySelector('.ilp-preview-visual');
        if (previewAnterior) previewAnterior.remove();
        
        enunciado.insertAdjacentElement('afterend', previewContainer);
        
      } else {
        // Se já for um div/span (modo visual), apenas adiciona
        const container = document.createElement('div');
        container.className = 'ilp-ilustracao-container';
        container.style.cssText = `margin-top:12px; text-align:center; max-width:${tamanho}px; margin:12px auto; padding:10px; background:#f8fafc; border:2px dashed #cbd5e1; border-radius:8px; ${filtro}; display:block !important;`;
        container.innerHTML = svg;
        enunciado.appendChild(container);
      }
      
      console.log('✅ [DEBUG] Ilustração processada com sucesso!');
      document.getElementById('ilp-modal').style.display = 'none';
      alert('🎨 Ilustração inserida no texto da questão! Ela aparecerá na prova impressa.');
    } else {
      console.error('🚨 [DEBUG] enunciado é null! Mostrando fallback.');
      alert('Não foi possível encontrar o campo da questão. Tente clicar no botão "Ilustrar" novamente.');
    }
  }
  console.log('🎨 [ILP v4] Script com DEBUG ativo!');
})();