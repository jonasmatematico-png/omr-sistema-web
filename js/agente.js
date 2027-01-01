// ========================================================================
// js/agente.js — AGENTE IA PEDAGÓGICO (Etapa B — Piloto Laboratório 2027)
// Construtor: chat especialista em agentes · Guardião: chat parceiro OMR
// Contrato: prefixo ag_ em TUDO; não toca em ia.js/menu.js/permissoes.js/
// PATCH v12/window.navegarPara; usa globais API_BASE_URL e supabase (config.js)
// Reversão: remover a linha <script src="js/agente.js"> do index.html
// Etapa B: persistência em adaptacoes_geradas (Aprovar/Editar/Recusar)
// ========================================================================
(function () {
  'use strict';
  if (window.__ag_carregado) return;
  window.__ag_carregado = true;

  var AG_VIEW_ID = 'view-inclusao-gerar';
  var AG_MODULO = 'inclusao_gerar';
  var ag_ultimoTexto = '';
  var ag_ultimoPerfilId = null;
  var ag_ultimoAlunoId = null;
  var ag_ultimoTema = '';
  var ag_ultimoDisciplina = '';

  // ---------- permissão: SOMENTE LEITURA ----------
  function ag_temPermissao() {
    try {
      var email = (localStorage.getItem('sb_email') || '').toLowerCase();
      if (typeof EMAIL_ADMIN_MASTER !== 'undefined' &&
          email === String(EMAIL_ADMIN_MASTER).toLowerCase()) return true;
      var mods = window.modulosAtivos;
      if (!mods) {
        var bruto = localStorage.getItem('modulos') || '';
        try { mods = JSON.parse(bruto); } catch (e) { mods = bruto.split(','); }
      }
      if (typeof mods === 'string') mods = mods.split(',');
      if (!Array.isArray(mods)) return false;
      mods = mods.map(function (m) { return String(m).trim(); });
      return mods.indexOf(AG_MODULO) !== -1 ||
             mods.indexOf('admin') !== -1 || mods.indexOf('todos') !== -1;
    } catch (e) { return false; }
  }

  // ---------- segurança: escape de HTML ----------
  function ag_escape(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ag_inline(s) {
    s = s.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/`([^`]+)`/g, '<code class="ag_code">$1</code>');
    return s;
  }
  function ag_renderMarkdown(texto) {
    var linhas = ag_escape(texto).split(/\r?\n/);
    var html = [], i = 0;
    function ehSep(c) { return /^:?-{2,}:?$/.test(c.replace(/\s/g, '')); }
    while (i < linhas.length) {
      var trim = linhas[i].trim();
      if (!trim) { i++; continue; }
      if (trim.indexOf('|') === 0) {
        var bloco = [];
        while (i < linhas.length && linhas[i].trim().indexOf('|') === 0) {
          bloco.push(linhas[i].trim()); i++;
        }
        var rows = bloco.map(function (l) {
          var p = l.split('|');
          if (p[0].trim() === '') p.shift();
          if (p.length && p[p.length - 1].trim() === '') p.pop();
          return p.map(function (x) { return x.trim(); });
        });
        var corpo = rows.filter(function (r) { return !r.every(ehSep); });
        if (!corpo.length) continue;
        html.push('<table class="ag_tabela"><thead><tr>' +
          corpo[0].map(function (c) { return '<th>' + ag_inline(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          corpo.slice(1).map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + ag_inline(c) + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody></table>');
        continue;
      }
      var m = trim.match(/^(#{1,6})\s+(.*)$/);
      if (m) {
        var nv = Math.min(m[1].length + 2, 6);
        html.push('<h' + nv + ' class="ag_h">' + ag_inline(m[2]) + '</h' + nv + '>');
        i++; continue;
      }
      if (/^-{3,}$/.test(trim)) { html.push('<hr class="ag_hr">'); i++; continue; }
      if (/^([-•*]|\d+[.)])\s+/.test(trim)) {
        var itens = [];
        while (i < linhas.length && /^\s*([-•*]|\d+[.)])\s+/.test(linhas[i])) {
          itens.push(linhas[i].trim().replace(/^([-•*]|\d+[.)])\s+/, '')); i++;
        }
        html.push('<ul class="ag_lista">' + itens.map(function (t) {
          return '<li>' + ag_inline(t) + '</li>';
        }).join('') + '</ul>');
        continue;
      }
      html.push('<p class="ag_p">' + ag_inline(trim) + '</p>');
      i++;
    }
    return html.join('');
  }

  // ---------- estilos ----------
  function ag_injetarEstilos() {
    if (document.getElementById('ag_estilos')) return;
    var st = document.createElement('style');
    st.id = 'ag_estilos';
    st.textContent = [
      '#ag_barra{margin:0 0 14px 0;display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.ag_dica{font-size:12px;color:#64748b}',
      '.ag_btn{cursor:pointer;border:none;border-radius:8px;padding:9px 14px;font-size:14px;font-weight:600}',
      '.ag_btn:disabled{opacity:.6;cursor:wait}',
      '.ag_btn_primario{background:#4f46e5;color:#fff}',
      '.ag_btn_primario:hover{filter:brightness(1.12)}',
      '.ag_btn_secundario{background:#e2e8f0;color:#334155}',
      '.ag_btn_sucesso{background:#16a34a;color:#fff}',
      '.ag_btn_sucesso:hover{filter:brightness(1.12)}',
      '.ag_btn_perigo{background:#dc2626;color:#fff}',
      '.ag_btn_perigo:hover{filter:brightness(1.12)}',
      '.ag_btn_aviso{background:#f59e0b;color:#fff}',
      '.ag_btn_aviso:hover{filter:brightness(1.12)}',
      '.ag_btn_fechar{background:transparent;color:#64748b;font-size:16px;padding:4px 8px}',
      '#ag_modal{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.55);padding:16px}',
      '#ag_modal.ag_aberto{display:flex}',
      '#ag_card{background:#fff;width:min(780px,96vw);max-height:88vh;overflow:auto;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.35);padding:20px 22px;color:#1e293b}',
      '.ag_topo{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}',
      '.ag_titulo{font-size:17px;font-weight:700}',
      '.ag_beta{font-size:10px;background:#fef3c7;color:#92400e;border-radius:999px;padding:2px 8px;margin-left:6px}',
      '.ag_label{display:block;font-size:12px;font-weight:600;color:#475569;margin:0 0 4px}',
      '.ag_input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;font-size:14px;background:#fff;color:#1e293b}',
      'textarea.ag_textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:10px;font-size:14px;font-family:inherit;min-height:300px;resize:vertical;background:#fff;color:#1e293b;line-height:1.5}',
      '.ag_linha{margin-bottom:10px}',
      '.ag_linha2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}',
      '.ag_acoes{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px}',
      '.ag_status{font-size:13px;color:#475569;min-height:18px;margin-bottom:8px}',
      '.ag_status.ag_erro{color:#b91c1c}',
      '.ag_status.ag_sucesso{color:#16a34a}',
      '.ag_resultado{font-size:14px;line-height:1.55}',
      '.ag_resultado .ag_p{margin:6px 0}',
      '.ag_h{margin:12px 0 6px;color:#312e81;font-size:15px}',
      '.ag_hr{border:none;border-top:1px solid #e2e8f0;margin:12px 0}',
      '.ag_tabela{border-collapse:collapse;width:100%;margin:10px 0;font-size:13px}',
      '.ag_tabela th{background:#eef2ff;color:#3730a3;text-align:left;padding:6px 8px;border:1px solid #e2e8f0}',
      '.ag_tabela td{padding:6px 8px;border:1px solid #e2e8f0;vertical-align:top}',
      '.ag_lista{margin:6px 0 6px 18px;padding:0}',
      '.ag_lista li{margin:3px 0}',
      '.ag_code{background:#f1f5f9;border-radius:4px;padding:1px 5px;font-size:12px}',
      '.ag_rodape{margin-top:14px;font-size:11px;color:#94a3b8;border-top:1px dashed #e2e8f0;padding-top:8px}',
      '.ag_offscreen{position:fixed;left:-9999px;top:0}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ag_status(msg, tipo) {
    var el = document.getElementById('ag_status');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'ag_status' + (tipo === 'erro' ? ' ag_erro' : tipo === 'sucesso' ? ' ag_sucesso' : '');
  }

  // ---------- modal ----------
  function ag_montarModal() {
    if (document.getElementById('ag_modal')) return;
    var m = document.createElement('div');
    m.id = 'ag_modal';
    m.innerHTML =
      '<div id="ag_card">' +
        '<div class="ag_topo"><div class="ag_titulo">🤖 Agente Pedagógico<span class="ag_beta">piloto</span></div>' +
        '<button type="button" id="ag_btnFechar" class="ag_btn ag_btn_fechar" title="Fechar">✕</button></div>' +
        '<div class="ag_linha"><label class="ag_label" for="ag_selectAluno">Aluno (perfil NEE)</label>' +
        '<select id="ag_selectAluno" class="ag_input"></select></div>' +
        '<div class="ag_linha2">' +
          '<div><label class="ag_label" for="ag_disciplina">Disciplina</label><input id="ag_disciplina" class="ag_input" value="Matemática"></div>' +
          '<div><label class="ag_label" for="ag_tema">Tema</label><input id="ag_tema" class="ag_input" value="Frações"></div>' +
        '</div>' +
        '<div class="ag_acoes" id="ag_acoesGerar">' +
          '<button type="button" id="ag_btnSugerir" class="ag_btn ag_btn_primario">✨ Gerar sugestão</button>' +
        '</div>' +
        '<div class="ag_acoes" id="ag_acoesDecisao" style="display:none">' +
          '<button type="button" id="ag_btnAprovar" class="ag_btn ag_btn_sucesso">✅ Aprovar</button>' +
          '<button type="button" id="ag_btnEditar" class="ag_btn ag_btn_aviso">✏️ Editar</button>' +
          '<button type="button" id="ag_btnRecusar" class="ag_btn ag_btn_perigo">❌ Recusar</button>' +
          '<button type="button" id="ag_btnNova" class="ag_btn ag_btn_secundario" style="display:none">🔄 Nova sugestão</button>' +
        '</div>' +
        '<div id="ag_status" class="ag_status"></div>' +
        '<div id="ag_resultado" class="ag_resultado"></div>' +
        '<div class="ag_rodape">Co-piloto: a sugestão é um rascunho para revisão do professor.</div>' +
      '</div>';
    document.body.appendChild(m);
    document.getElementById('ag_btnFechar').addEventListener('click', ag_fecharModal);
    document.getElementById('ag_btnSugerir').addEventListener('click', ag_gerar);
    document.getElementById('ag_btnAprovar').addEventListener('click', function () { ag_salvar('aprovada'); });
    document.getElementById('ag_btnEditar').addEventListener('click', ag_entrarEmEdicao);
    document.getElementById('ag_btnRecusar').addEventListener('click', function () { ag_salvar('recusada'); });
    document.getElementById('ag_btnNova').addEventListener('click', ag_resetarParaGerar);
    m.addEventListener('click', function (ev) { if (ev.target === m) ag_fecharModal(); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && m.classList.contains('ag_aberto')) ag_fecharModal();
    });
  }

  function ag_abrirModal() {
    if (!ag_temPermissao()) { alert('🔒 Sem permissão para o Agente IA.'); return; }
    ag_montarModal();
    document.getElementById('ag_modal').classList.add('ag_aberto');
    ag_status('Escolha o aluno e o tema, depois clique em "Gerar sugestão".');
    ag_carregarAlunos();
  }
  function ag_fecharModal() {
    var m = document.getElementById('ag_modal');
    if (m) m.classList.remove('ag_aberto');
  }

  async function ag_carregarAlunos() {
    var sel = document.getElementById('ag_selectAluno');
    sel.innerHTML = '<option value="">Carregando alunos…</option>';
    try {
      var resp = await supabase.from('perfis_nee')
        .select('id, aluno_id, nome_aluno, tipo_nee, turma_id')
        .order('nome_aluno');
      if (resp.error) throw resp.error;
      var dados = resp.data || [];
      if (!dados.length) {
        sel.innerHTML = '<option value="">Nenhum perfil NEE cadastrado</option>';
        return;
      }
      sel.innerHTML = '<option value="">Selecione o aluno…</option>' + dados.map(function (a) {
        var rotulo = (a.nome_aluno || ('Aluno ' + a.aluno_id)) + ' — ' + (a.tipo_nee || 'NEE') +
          (a.turma_id ? ' (turma ' + a.turma_id + ')' : '');
        return '<option value="' + ag_escape(String(a.aluno_id)) + '" data-perfil-id="' + ag_escape(String(a.id)) + '">' + ag_escape(rotulo) + '</option>';
      }).join('');
    } catch (e) {
      sel.innerHTML = '<option value="">Erro ao carregar alunos</option>';
      ag_status('⚠️ Não consegui ler perfis_nee: ' + (e.message || e), 'erro');
    }
  }

  async function ag_gerar() {
    if (!ag_temPermissao()) { ag_status('🔒 Sem permissão.', 'erro'); return; }
    var sel = document.getElementById('ag_selectAluno');
    var alunoId = sel.value;
    var perfilId = sel.options[sel.selectedIndex]?.getAttribute('data-perfil-id') || null;
    var tema = (document.getElementById('ag_tema').value || '').trim() || 'Frações';
    var disciplina = (document.getElementById('ag_disciplina').value || '').trim() || 'Matemática';
    if (!alunoId) { ag_status('Escolha um aluno primeiro. 🙂', 'erro'); return; }
    
    ag_ultimoAlunoId = alunoId;
    ag_ultimoPerfilId = perfilId;
    ag_ultimoTema = tema;
    ag_ultimoDisciplina = disciplina;

    var btn = document.getElementById('ag_btnSugerir');
    btn.disabled = true;
    document.getElementById('ag_resultado').innerHTML = '';
    document.getElementById('ag_acoesDecisao').style.display = 'none';
    document.getElementById('ag_acoesGerar').style.display = 'flex';
    ag_status('🤖 O agente está pensando… (perfil → SVG → texto; até ~1 min se o servidor estiver acordando)');
    var ctrl = new AbortController();
    var t = setTimeout(function () { ctrl.abort(); }, 120000);
    try {
      var r = await fetch(API_BASE_URL + '/api/agente/sugerir_adaptacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aluno_id: alunoId, disciplina: disciplina, tema: tema }),
        signal: ctrl.signal
      });
      var j = await r.json().catch(function () { return { sucesso: false, erro: 'HTTP ' + r.status }; });
      if (!j.sucesso) throw new Error(j.erro || ('HTTP ' + r.status));
      if (!j.sugestao_ia) throw new Error('O agente não retornou texto desta vez. Tente novamente.');
      ag_ultimoTexto = j.sugestao_ia;
      document.getElementById('ag_resultado').innerHTML = ag_renderMarkdown(j.sugestao_ia);
      document.getElementById('ag_acoesGerar').style.display = 'none';
      document.getElementById('ag_acoesDecisao').style.display = 'flex';
      ag_status('✅ Sugestão pronta. Revise e decida: Aprovar, Editar ou Recusar.');
    } catch (e) {
      ag_status('⚠️ ' + (e.name === 'AbortError'
        ? 'Tempo esgotado (servidor dormindo?). Tente de novo em instantes.'
        : (e.message || e)), 'erro');
    } finally {
      clearTimeout(t);
      btn.disabled = false;
    }
  }

  // ---------- Edição ----------
  function ag_entrarEmEdicao() {
    var resultado = document.getElementById('ag_resultado');
    if (!ag_ultimoTexto) return;
    resultado.innerHTML = '<textarea id="ag_textareaEdicao" class="ag_textarea">' + ag_escape(ag_ultimoTexto) + '</textarea>';
    document.getElementById('ag_acoesDecisao').innerHTML =
      '<button type="button" id="ag_btnSalvarEdicao" class="ag_btn ag_btn_sucesso">💾 Salvar edição</button>' +
      '<button type="button" id="ag_btnCancelarEdicao" class="ag_btn ag_btn_secundario">↩️ Cancelar</button>';
    document.getElementById('ag_btnSalvarEdicao').addEventListener('click', function () {
      ag_ultimoTexto = document.getElementById('ag_textareaEdicao').value;
      ag_salvar('editada');
    });
    document.getElementById('ag_btnCancelarEdicao').addEventListener('click', function () {
      document.getElementById('ag_resultado').innerHTML = ag_renderMarkdown(ag_ultimoTexto);
      document.getElementById('ag_acoesDecisao').innerHTML =
        '<button type="button" id="ag_btnAprovar" class="ag_btn ag_btn_sucesso">✅ Aprovar</button>' +
        '<button type="button" id="ag_btnEditar" class="ag_btn ag_btn_aviso">✏️ Editar</button>' +
        '<button type="button" id="ag_btnRecusar" class="ag_btn ag_btn_perigo">❌ Recusar</button>' +
        '<button type="button" id="ag_btnNova" class="ag_btn ag_btn_secundario">🔄 Nova sugestão</button>';
      document.getElementById('ag_btnAprovar').addEventListener('click', function () { ag_salvar('aprovada'); });
      document.getElementById('ag_btnEditar').addEventListener('click', ag_entrarEmEdicao);
      document.getElementById('ag_btnRecusar').addEventListener('click', function () { ag_salvar('recusada'); });
      document.getElementById('ag_btnNova').addEventListener('click', ag_resetarParaGerar);
      ag_status('Edição cancelada. Texto original restaurado.');
    });
    ag_status('✏️ Modo edição. Altere o texto e clique em "Salvar edição".');
  }

  function ag_resetarParaGerar() {
  document.getElementById('ag_resultado').innerHTML = '';
  
  // Restaura os botões de decisão originais
  document.getElementById('ag_acoesDecisao').innerHTML =
    '<button type="button" id="ag_btnAprovar" class="ag_btn ag_btn_sucesso">✅ Aprovar</button>' +
    '<button type="button" id="ag_btnEditar" class="ag_btn ag_btn_aviso">✏️ Editar</button>' +
    '<button type="button" id="ag_btnRecusar" class="ag_btn ag_btn_perigo">❌ Recusar</button>' +
    '<button type="button" id="ag_btnNova" class="ag_btn ag_btn_secundario" style="display:none">🔄 Nova sugestão</button>';
  
  // Reatribui os event listeners
  document.getElementById('ag_btnAprovar').addEventListener('click', function () { ag_salvar('aprovada'); });
  document.getElementById('ag_btnEditar').addEventListener('click', ag_entrarEmEdicao);
  document.getElementById('ag_btnRecusar').addEventListener('click', function () { ag_salvar('recusada'); });
  document.getElementById('ag_btnNova').addEventListener('click', ag_resetarParaGerar);
  
  // Esconde os botões de decisão e mostra o botão de gerar
  document.getElementById('ag_acoesDecisao').style.display = 'none';
  document.getElementById('ag_acoesGerar').style.display = 'flex';
  ag_status('Pronto para nova sugestão. Ajuste o tema se quiser e clique em "Gerar".');
 }

  // ---------- Persistência ----------
  async function ag_salvar(feedback) {
    if (!ag_temPermissao()) { ag_status('🔒 Sem permissão.', 'erro'); return; }
    if (!ag_ultimoTexto) { ag_status('Nada para salvar.', 'erro'); return; }
    
    var professorEmail = localStorage.getItem('sb_email') || 'agente_ia_piloto';
    var promptUsado = 'Adaptação pedagógica para ' + ag_ultimoDisciplina + ' sobre ' + ag_ultimoTema;
    
    ag_status('💾 Salvando no prontuário…');
    try {
      // 🔑 PEGA O TOKEN DA SESSÃO LOGADA
      var sessao = await supabase.auth.getSession();
      var token = sessao?.data?.session?.access_token || '';
      
      var r = await fetch(API_BASE_URL + '/api/agente/salvar_sugestao', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token   // 🔑 ENVIA O TOKEN
        },
        body: JSON.stringify({
          aluno_id: ag_ultimoAlunoId,
          perfil_nee_id: ag_ultimoPerfilId,
          tema: ag_ultimoTema,
          disciplina: ag_ultimoDisciplina,
          texto_sugestao: ag_ultimoTexto,
          feedback: feedback,
          texto_editado: feedback === 'editada' ? ag_ultimoTexto : null,
          prompt_usado: promptUsado,
          professor_email: professorEmail
        })
      });
      var j = await r.json().catch(function () { return { sucesso: false, erro: 'HTTP ' + r.status }; });
      if (!j.sucesso) throw new Error(j.erro || ('HTTP ' + r.status));
      
      var msg = feedback === 'aprovada' ? '✅ Aprovada e salva no prontuário!' :
                feedback === 'editada' ? '✏️ Edição salva no prontuário!' :
                '❌ Registrada como recusada (para aprendizado).';
      ag_status(msg, 'sucesso');
      
      // Esconde botões de decisão após salvar
      document.getElementById('ag_acoesDecisao').innerHTML =
        '<button type="button" id="ag_btnNova" class="ag_btn ag_btn_secundario">🔄 Nova sugestão</button>';
      document.getElementById('ag_btnNova').addEventListener('click', ag_resetarParaGerar);
    } catch (e) {
      ag_status('⚠️ Erro ao salvar: ' + (e.message || e), 'erro');
    }
}

  // ---------- âncora ----------
  function ag_montarBarra(view) {
    if (document.getElementById('ag_barra')) return;
    var barra = document.createElement('div');
    barra.id = 'ag_barra';
    barra.innerHTML =
      '<button type="button" id="ag_btnAbrir" class="ag_btn ag_btn_primario">🤖 Sugestão do Agente IA</button>' +
      '<span class="ag_dica">Co-piloto de inclusão: lê o perfil NEE e sugere adaptação com apoio visual.</span>';
    view.insertBefore(barra, view.firstChild);
    document.getElementById('ag_btnAbrir').addEventListener('click', ag_abrirModal);
  }

  function ag_iniciar() {
    if (typeof API_BASE_URL === 'undefined' || typeof supabase === 'undefined') return;
    ag_injetarEstilos();
    var tentativas = 0;
    var timer = setInterval(function () {
      tentativas++;
      var view = document.getElementById(AG_VIEW_ID);
      if (view) {
        ag_montarBarra(view);
        var obs = new MutationObserver(function () {
          if (!document.getElementById('ag_barra')) ag_montarBarra(view);
        });
        obs.observe(view, { childList: true });
        clearInterval(timer);
      } else if (tentativas >= 15) clearInterval(timer);
    }, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ag_iniciar);
  else ag_iniciar();
})();