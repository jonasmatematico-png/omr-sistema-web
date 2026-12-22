// ========================================================================
// 🧩 MÓDULO DE INCLUSÃO — FASES 1 + 2 (VERSÃO COMPLETA E UNIFICADA)
// Perfis NEE • IA (Groq/Gemini) • Co-Piloto editável • Adaptações salvas • PDF NEE
// ========================================================================

const API_INCLUSAO = 'https://omr-backend-laboratorio.onrender.com';

let perfisNEE = [];
let adaptacaoAtual = null;
let adaptacoesCache = [];
let mapaPerfisAdapt = {};
let _undoAdapt = null;
let _undoTimer = null;

// ------------------------------------------------------------------------
// Estilos do módulo (lista, scrollbar próprio, hover)
// ------------------------------------------------------------------------
(function injetarEstilosInclusao() {
    if (document.getElementById('estilos-inclusao')) return;
    const s = document.createElement('style');
    s.id = 'estilos-inclusao';
    s.textContent = `
        #listaAdaptacoesSalvas { max-height: 560px; overflow-y: auto; padding-right: 6px; margin-top: 12px; }
        #listaAdaptacoesSalvas::-webkit-scrollbar, .nee-scroll::-webkit-scrollbar { width: 10px; }
        #listaAdaptacoesSalvas::-webkit-scrollbar-track, .nee-scroll::-webkit-scrollbar-track { background: #f3e5f5; border-radius: 8px; }
        #listaAdaptacoesSalvas::-webkit-scrollbar-thumb, .nee-scroll::-webkit-scrollbar-thumb { background: linear-gradient(#6a1b9a, #008080); border-radius: 8px; }
        #listaAdaptacoesSalvas::-webkit-scrollbar-thumb:hover, .nee-scroll::-webkit-scrollbar-thumb:hover { background: linear-gradient(#4a148c, #00695c); }
        .adapt-item { border-left: 4px solid #6a1b9a; transition: transform .15s ease, box-shadow .15s ease; }
        .adapt-item:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(106,27,154,.15); }
        .adapt-badge { display:inline-block; padding:2px 8px; border-radius:4px; font-size:11px; font-weight:700; margin-left:6px; }
        .adapt-meta { font-size:12px; color:#666; margin-top:4px; line-height:1.5; }
        .adapt-acoes { display:flex; gap:6px; flex-wrap:wrap; align-items:center; }
        .nee-scroll { scrollbar-width: thin; scrollbar-color: #6a1b9a #f3e5f5; }
        #barraUndoAdaptacao { position:fixed; left:50%; bottom:24px; transform:translateX(-50%); z-index:100000;
            background:#1f2430; color:#fff; padding:12px 16px; border-radius:12px; display:flex; gap:14px; align-items:center;
            box-shadow:0 10px 30px rgba(0,0,0,.35); font-family:Arial,sans-serif; font-size:14px; }
        #barraUndoAdaptacao button { background:#00bfa5; color:#062b26; border:none; padding:8px 14px; border-radius:8px; font-weight:700; cursor:pointer; }
        #barraUndoAdaptacao button:hover { background:#00e0c2; }
    `;
    document.head.appendChild(s);
})();

// ------------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------------
function badgeNEE(tipo) {
    const map = {
        'TEA': 'background:#e3f2fd; color:#1565c0;',
        'TDAH': 'background:#fff3e0; color:#e65100;',
        'TEA_TDAH': 'background:#f3e5f5; color:#6a1b9a;'
    };
    return `<span class="adapt-badge" style="${map[tipo] || 'background:#eee; color:#555;'}">${tipo === 'TEA_TDAH' ? 'TEA+TDAH' : (tipo || 'NEE')}</span>`;
}
function formatarDataAdapt(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function nl2br(t) { return String(t || '').replace(/\n/g, '<br>'); }
function perfilDeAdaptacao(reg) {
    return mapaPerfisAdapt[reg.perfil_nee_id] || { id: reg.perfil_nee_id, nome_aluno: 'Aluno (perfil removido)', tipo_nee: '', aluno_id: reg.aluno_id };
}

// ========================================================================
// 📋 PERFIS NEE
// ========================================================================
async function carregarPerfisNEE() {
    const lista = document.getElementById('listaPerfisNEE');
    if (!lista) return;
    lista.innerHTML = '<div class="loading">Carregando...</div>';
    const email = localStorage.getItem('sb_email');
    try {
        const r = await sbFetch('GET', `/rest/v1/perfis_nee?email_professor=eq.${email}&order=criado_em.desc`);
        if (!r.ok) { lista.innerHTML = '<p style="color:#dc3545;">Erro ao carregar perfis.</p>'; return; }
        const data = await r.json();
        perfisNEE = data;
        if (!data.length) { lista.innerHTML = '<p style="color:#888; text-align:center; padding:20px;">Nenhum perfil cadastrado ainda.</p>'; return; }
        lista.innerHTML = data.map(p => `
            <div class="prova-item adapt-item">
                <div class="prova-item-info">
                    <strong>${escaparHTML(p.nome_aluno)}</strong> ${badgeNEE(p.tipo_nee)}
                    <div class="adapt-meta">
                        Nível ${p.nivel_suporte} • +${p.tempo_adicional_minutos}min<br>
                        <strong>Preferências:</strong> ${escaparHTML((p.estrategias_preferenciais || []).join(', ') || 'Nenhuma')}<br>
                        <strong>Evitar:</strong> ${escaparHTML((p.estrategias_evitar || []).join(', ') || 'Nenhuma')}
                        ${p.observacoes_geral ? `<br><em>"${escaparHTML(p.observacoes_geral)}"</em>` : ''}
                    </div>
                </div>
                <div class="adapt-acoes">
                    <button class="btn btn-danger btn-sm" onclick="excluirPerfilNEE('${p.id}')">🗑️</button>
                </div>
            </div>`).join('');
    } catch (e) { lista.innerHTML = '<p style="color:#dc3545;">Falha de conexão.</p>'; }
}

async function excluirPerfilNEE(id) {
    if (!confirm('Tem certeza que deseja excluir este perfil?')) return;
    try {
        const r = await sbFetch('DELETE', `/rest/v1/perfis_nee?id=eq.${id}`);
        if (!r.ok) { toast('❌ Erro ao excluir', 'error'); return; }
        toast('✅ Perfil excluído!', 'success');
        await carregarPerfisNEE();
    } catch (e) { toast('❌ Erro: ' + e.message, 'error'); }
}

// ========================================================================
// 👤 CARREGAR ALUNOS DA TURMA SELECIONADA (CORRIGIDO)
// ========================================================================
async function carregarAlunosNEE() {
    const turmaId = parseInt(document.getElementById('selTurmaNEE').value);
    const selectAluno = document.getElementById('selAlunoNEE');

    if (!selectAluno) return;

    if (!turmaId) {
        selectAluno.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
        return;
    }

    selectAluno.innerHTML = '<option value="">⏳ Carregando alunos...</option>';

    try {
        const { data: alunos, error } = await supabase
            .from('alunos')
            .select('id, nome_completo')  // ✅ Nome correto da coluna
            .eq('id_turma', turmaId)       // ✅ Nome correto da coluna
            .eq('status', 'ativo')         // ✅ Só alunos ativos
            .order('nome_completo', { ascending: true });

        if (error) {
            console.error('❌ [INCLUSÃO] Erro Supabase:', error);
            throw error;
        }

        selectAluno.innerHTML = '<option value="">-- Selecione o aluno --</option>';

        if (alunos && alunos.length > 0) {
            alunos.forEach(aluno => {
                const option = document.createElement('option');
                option.value = aluno.id;
                option.textContent = aluno.nome_completo;  // ✅ Nome correto
                selectAluno.appendChild(option);
            });
            console.log(`✅ [INCLUSÃO] ${alunos.length} alunos carregados`);
        } else {
            selectAluno.innerHTML = '<option value="">Nenhum aluno ativo nesta turma</option>';
        }
    } catch (e) {
        console.error('❌ [INCLUSÃO] Erro ao carregar alunos:', e);
        selectAluno.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 💾 SALVAR PERFIL NEE (CORRIGIDO - GARANTE TURMA_ID)
// ========================================================================
async function salvarPerfilNEE() {
    const selectTurma = document.getElementById('selTurmaNEE');
    const selectAluno = document.getElementById('selAlunoNEE');

    const turmaId = parseInt(selectTurma.value);
    const alunoId = parseInt(selectAluno.value);
    const tipoNEE = document.getElementById('tipoNEE').value;
    const nivelSuporte = parseInt(document.getElementById('nivelSuporte').value);
    const tempoAdicional = parseInt(document.getElementById('tempoAdicional').value) || 0;
    const observacoes = document.getElementById('observacoesNEE').value;

    // Pega estratégias como ARRAYS (para jsonb)
    const estrategiasPref = Array.from(document.querySelectorAll('.estrategia-pref:checked')).map(c => c.value);
    const estrategiasEvitar = Array.from(document.querySelectorAll('.estrategia-evitar:checked')).map(c => c.value);

    // ✅ VALIDAÇÃO: Verifica se turma e aluno foram selecionados
    if (!turmaId || !alunoId) {
        toast('⚠️ Selecione a turma e o aluno antes de salvar!', 'error');
        console.error('❌ [INCLUSÃO] Turma ou aluno não selecionados:', { turmaId, alunoId });
        return;
    }

    // ✅ LOG para debug
    console.log('🔍 [INCLUSÃO] Dados a salvar:', {
        turmaId,
        alunoId,
        tipoNEE,
        nivelSuporte,
        tempoAdicional
    });

    const professorId = getUsuarioLogadoId();
    const emailProfessor = localStorage.getItem('sb_email');

    // ✅ BUSCA O NOME DO ALUNO DIRETAMENTE DO BANCO
    const { data: alunoData, error: alunoError } = await supabase
        .from('alunos')
        .select('nome_completo, id_turma')
        .eq('id', alunoId)
        .single();

    if (alunoError) {
        console.error('❌ [INCLUSÃO] Erro ao buscar nome do aluno:', alunoError);
        toast('Erro ao buscar dados do aluno', 'error');
        return;
    }

    const nomeAluno = alunoData?.nome_completo || 'Aluno não identificado';

    // ✅ GARANTE QUE A TURMA DO ALUNO BATE COM A TURMA SELECIONADA
    const turmaFinal = alunoData?.id_turma || turmaId;

    console.log('✅ [INCLUSÃO] Nome do aluno:', nomeAluno);
    console.log('✅ [INCLUSÃO] Turma final:', turmaFinal);

    const dados = {
        aluno_id: alunoId,
        nome_aluno: nomeAluno,
        turma_id: turmaFinal,  // ✅ Usa a turma do aluno (ou a selecionada)
        professor_id: professorId,
        email_professor: emailProfessor,
        tipo_nee: tipoNEE,
        nivel_suporte: nivelSuporte,
        tempo_adicional_minutos: tempoAdicional,
        estrategias_preferenciais: estrategiasPref,
        estrategias_evitar: estrategiasEvitar,
        observacoes_geral: observacoes,
        atualizado_em: new Date().toISOString()
    };

    console.log('💾 [INCLUSÃO] Salvando dados:', dados);

    try {
        // Verifica se já existe perfil para este aluno
        const { data: existente, error: erroBusca } = await supabase
            .from('perfis_nee')
            .select('id')
            .eq('aluno_id', alunoId)
            .maybeSingle();

        if (erroBusca) throw erroBusca;

        let response;
        if (existente) {
            console.log('✏️ [INCLUSÃO] Atualizando perfil existente:', existente.id);
            response = await supabase
                .from('perfis_nee')
                .update(dados)
                .eq('id', existente.id)
                .select();
        } else {
            console.log('➕ [INCLUSÃO] Criando novo perfil');
            response = await supabase
                .from('perfis_nee')
                .insert([dados])
                .select();
        }

        if (response.error) throw response.error;

        toast('✅ Perfil NEE salvo com sucesso!', 'success');
        await carregarPerfisNEE();

    } catch (e) {
        console.error('❌ [INCLUSÃO] Erro ao salvar perfil:', e);
        toast('Erro ao salvar: ' + e.message, 'error');
    }
}

// ========================================================================
// 🎯 GERAÇÃO COM IA
// ========================================================================
async function carregarPerfisParaSelect() {
    const sel = document.getElementById('selPerfilAdaptacao');
    if (!sel) return;
    sel.innerHTML = '<option value="">Carregando perfis...</option>';
    try {
        const email = localStorage.getItem('sb_email');
        const r = await sbFetch('GET', `/rest/v1/perfis_nee?email_professor=eq.${email}&order=nome_aluno.asc`);
        const perfis = r.ok ? await r.json() : [];
        perfisNEE = perfis;
        sel.innerHTML = perfis.length
            ? '<option value="">Selecione o aluno...</option>' + perfis.map(p => `<option value="${p.id}">${escaparHTML(p.nome_aluno)} (${p.tipo_nee} - Nível ${p.nivel_suporte})</option>`).join('')
            : '<option value="">Nenhum perfil — cadastre primeiro em 🧩 Perfis de Alunos</option>';
    } catch (e) { sel.innerHTML = '<option value="">Erro ao carregar perfis</option>'; }
    await carregarAdaptacoesSalvas();
}

async function chamarIaAdaptacao(perfil, original, contexto) {
    const resp = await fetch(API_INCLUSAO + '/api/gerar_adaptacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perfil, atividade_original: original, contexto })
    });
    const dados = await resp.json();
    if (!resp.ok || !dados.sucesso) throw new Error(dados.erro || 'Erro na IA');
    return dados;
}

// ========================================================================
// 🤖 GERAR ADAPTAÇÃO COM IA (USANDO PERFIL COMPLETO DO ALUNO)
// ========================================================================
async function gerarAdaptacaoIA() {
    const alunoId = parseInt(document.getElementById('selPerfilAdaptacao').value);
    const disciplina = document.getElementById('adaptDisciplina').value;
    const ano = document.getElementById('adaptAno').value;
    const tema = document.getElementById('adaptTema').value;
    const habilidade = document.getElementById('adaptHabilidade').value;
    const atividadeOriginal = document.getElementById('adaptOriginal').value;
    const resultadoDiv = document.getElementById('resultadoAdaptacao'); // Verifique se existe este div

    if (!alunoId) {
        toast('⚠️ Selecione um aluno com perfil NEE!', 'error');
        return;
    }

    if (!atividadeOriginal.trim()) {
        toast('⚠️ Cole a atividade original para adaptar!', 'error');
        return;
    }

    if (resultadoDiv) resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA analisando perfil e gerando adaptação...</p>';

    try {
        // 1. Busca o perfil NEE completo do aluno
        const { data: perfil, error: perfilError } = await supabase
            .from('perfis_nee')
            .select('*')
            .eq('aluno_id', alunoId)
            .single();

        if (perfilError) throw perfilError;

        // 2. Busca o nome real do aluno
        const { data: alunoData, error: alunoError } = await supabase
            .from('alunos')
            .select('nome_completo')
            .eq('id', alunoId)
            .single();

        if (alunoError) throw alunoError;

        const nomeAluno = alunoData?.nome_completo || 'Aluno';
        const tipoNEE = perfil.tipo_nee || 'NEE';
        const nivelSuporte = perfil.nivel_suporte || '?';
        const estrategiasPref = Array.isArray(perfil.estrategias_preferenciais)
            ? perfil.estrategias_preferenciais.join(', ')
            : (perfil.estrategias_preferenciais || 'não informadas');
        const estrategiasEvitar = Array.isArray(perfil.estrategias_evitar)
            ? perfil.estrategias_evitar.join(', ')
            : (perfil.estrategias_evitar || 'não informadas');
        const tempoAdicional = perfil.tempo_adicional_minutos || 0;
        const observacoes = perfil.observacoes_geral || 'nenhuma';

        // 3. Monta o prompt completo
        const prompt = `Você é um especialista em Educação Inclusiva e adaptação curricular.

DADOS DO ALUNO:
👤 Nome: ${nomeAluno}
🧩 Tipo de NEE: ${tipoNEE}
📊 Nível de suporte: ${nivelSuporte}/5
⏱️ Tempo adicional sugerido: ${tempoAdicional} minutos
✅ Estratégias preferenciais: ${estrategiasPref}
❌ Estratégias a evitar: ${estrategiasEvitar}
📝 Observações: ${observacoes}

DADOS DA AULA:
📚 Disciplina: ${disciplina}
🎓 Ano/Série: ${ano}
🎯 Tema: ${tema}
🔗 Habilidade/Descritor: ${habilidade || 'Não especificado'}

ATIVIDADE ORIGINAL:
${atividadeOriginal}

TAREFA:
Crie uma ADAPTAÇÃO CURRICULAR completa para esta atividade, considerando:

1. 📝 ATIVIDADE ADAPTADA:
   - Reescreva a atividade mantendo o mesmo objetivo de aprendizagem
   - Use linguagem clara e direta
   - Aplique as estratégias preferenciais do aluno
   - Evite as estratégias que podem dificultar a aprendizagem

2. 🎯 AJUSTES ESPECÍFICOS:
   - Reduza a quantidade de questões se necessário
   - Use apoio visual (descreva como implementar)
   - Divida em etapas menores
   - Inclua exemplos resolvidos

3. ⏱️ TEMPO E APOIO:
   - Sugira tempo adicional (${tempoAdicional} minutos recomendados)
   - Indique quando o professor deve intervir
   - Sugira material de apoio concreto

4. ✅ CRITÉRIOS DE AVALIAÇÃO ADAPTADOS:
   - Como verificar se o aluno alcançou o objetivo
   - O que considerar como sucesso nesta adaptação

Responda em português, formato organizado e prático.`;

        // 4. Chama a IA
        const resposta = await chamarIA(prompt, 'adaptacao_nee');

        if (resultadoDiv) {
            resultadoDiv.innerHTML = `
                <div style="background: #fef3c7; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b; font-size: 13px; white-space: pre-wrap; line-height: 1.6; max-height: 500px; overflow-y: auto;">${resposta}</div>
                <div style="display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap;">
                    <button class="btn btn-sm btn-primary" onclick="copiarAdaptacao()">📋 Copiar Adaptação</button>
                    <button class="btn btn-sm btn-secondary" onclick="limparAdaptacao()">🗑️ Limpar</button>
                </div>
            `;
        }

    } catch (e) {
        console.error('❌ [INCLUSÃO] Erro ao gerar adaptação:', e);
        if (resultadoDiv) resultadoDiv.innerHTML = `<p style="color: #dc3545;">Erro: ${e.message}</p>`;
    }
}

// Função auxiliar para copiar
function copiarAdaptacao() {
    const resultadoDiv = document.getElementById('resultadoAdaptacao');
    const textoDiv = resultadoDiv?.querySelector('div');
    if (textoDiv) {
        navigator.clipboard.writeText(textoDiv.textContent).then(() => {
            toast('📋 Adaptação copiada!', 'success');
        });
    }
}

// Função auxiliar para limpar
function limparAdaptacao() {
    const resultadoDiv = document.getElementById('resultadoAdaptacao');
    if (resultadoDiv) resultadoDiv.innerHTML = '';
    document.getElementById('adaptOriginal').value = '';
    toast('🗑️ Limpo!', 'info');
}

// ========================================================================
// 👀 MODO CO-PILOTO (edição completa)
// ========================================================================
function abrirModoCopiloto() {
    if (!adaptacaoAtual) return;
    const a = adaptacaoAtual.adaptacao || {};
    const questoes = a.questoes || [];
    const antigo = document.getElementById('modalCoPiloto');
    if (antigo) antigo.remove();
    const editando = !!adaptacaoAtual.id;

    const modalHTML = `
    <div id="modalCoPiloto" class="modal active" style="z-index:10000;">
        <div class="modal-content" style="max-width:95%; width:95%; max-height:90vh; overflow-y:auto;">
            <div class="modal-header">
                <h3>🎯 Co-Piloto — ${escaparHTML(adaptacaoAtual.perfil.nome_aluno)} (${adaptacaoAtual.perfil.tipo_nee}) ${editando ? '• ✏️ editando salva' : '• ✨ nova'}</h3>
                <button class="btn btn-sm" onclick="fecharModal('modalCoPiloto')">✕</button>
            </div>
            <div class="modal-body">
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px;">
                    <div>
                        <h4 style="color:#1565c0;">📄 Atividade Original</h4>
                        <div class="nee-scroll" style="border:2px solid #1565c0; padding:15px; border-radius:8px; background:#f5f5f5; white-space:pre-wrap; max-height:500px; overflow-y:auto;">${escaparHTML(adaptacaoAtual.original)}</div>
                    </div>
                    <div>
                        <h4 style="color:#6a1b9a;">🧩 Adaptada pela IA (edite à vontade)</h4>
                        <div class="nee-scroll" style="border:2px solid #6a1b9a; padding:15px; border-radius:8px; background:#f3e5f5; max-height:500px; overflow-y:auto;">
                            <label style="font-weight:bold;">Título</label>
                            <input id="adaptTitulo" value="${escaparHTML(a.titulo || '')}" style="width:100%; margin-bottom:10px;">
                            <label style="font-weight:bold;">Instruções gerais</label>
                            <textarea id="adaptInstrucoes" rows="2" style="width:100%; margin-bottom:10px;">${escaparHTML(a.instrucoes_gerais || '')}</textarea>
                            <label style="font-weight:bold;">⏰ Tempo sugerido (min)</label>
                            <input type="number" id="adaptTempo" value="${a.tempo_sugerido_minutos || 30}" style="width:120px; margin-bottom:10px;">
                            <div style="background:#fff; padding:10px; border-radius:6px; margin-bottom:12px; border:1px dashed #f0b429;">
                                <strong>💡 Exemplo resolvido</strong>
                                <textarea id="adaptExemploEnun" rows="2" style="width:100%; margin-top:6px;" placeholder="Enunciado do exemplo">${escaparHTML((a.exemplo_resolvido && a.exemplo_resolvido.enunciado) || '')}</textarea>
                                <textarea id="adaptExemploResp" rows="2" style="width:100%; margin-top:6px;" placeholder="Resposta do exemplo">${escaparHTML((a.exemplo_resolvido && a.exemplo_resolvido.resposta) || '')}</textarea>
                            </div>
                            ${questoes.map((q, i) => `
                            <div style="background:#fff; padding:12px; border-radius:6px; margin-bottom:12px; border:1px solid #e1bee7;">
                                <strong style="color:#6a1b9a;">Questão ${q.numero || (i + 1)}</strong>
                                <textarea id="adaptEnun${i}" rows="4" style="width:100%; margin-top:6px;">${escaparHTML(q.enunciado || '')}</textarea>
                                <label style="font-size:12px; font-weight:bold; margin-top:6px; display:block;">📝 Passos (um por linha)</label>
                                <textarea id="adaptPassos${i}" rows="2" style="width:100%;">${escaparHTML((q.passos || []).join('\n'))}</textarea>
                                <label style="font-size:12px; font-weight:bold; margin-top:6px; display:block;">🔤 Alternativas (uma por linha, ex: "A) ...")</label>
                                <textarea id="adaptAlts${i}" rows="3" style="width:100%;">${escaparHTML((q.alternativas || []).join('\n'))}</textarea>
                                <div style="display:flex; gap:10px; margin-top:6px; flex-wrap:wrap;">
                                    <div>
                                        <label style="font-size:12px; font-weight:bold;">✅ Resposta</label><br>
                                        <select id="adaptResp${i}">
                                            ${['', 'A', 'B', 'C', 'D', 'E'].map(l => `<option value="${l}" ${q.resposta_correta === l ? 'selected' : ''}>${l || '—'}</option>`).join('')}
                                        </select>
                                    </div>
                                    <div style="flex:1; min-width:200px;">
                                        <label style="font-size:12px; font-weight:bold;">🖼️ Imagem sugerida</label>
                                        <input id="adaptImg${i}" value="${escaparHTML(q.imagem_sugerida || '')}" style="width:100%;">
                                    </div>
                                </div>
                                <label style="font-size:12px; font-weight:bold; margin-top:6px; display:block;">💡 Dica visual</label>
                                <input id="adaptDica${i}" value="${escaparHTML(q.dica_visual || '')}" style="width:100%;">
                            </div>`).join('')}
                        </div>
                    </div>
                </div>
                <div style="display:flex; gap:10px; margin-top:20px; justify-content:flex-end; flex-wrap:wrap;">
                    <button class="btn btn-secondary" onclick="fecharModal('modalCoPiloto')">Cancelar</button>
                    <button class="btn btn-warn" onclick="regenerarAdaptacao()">🔄 Gerar Novamente</button>
                    <button class="btn btn-primary" onclick="imprimirAdaptacaoAtual('aluno')">📄 PDF Aluno</button>
                    <button class="btn btn-primary" onclick="imprimirAdaptacaoAtual('professor')">📋 PDF Professor</button>
                    <button class="btn btn-success" onclick="salvarAdaptacao()">${editando ? '💾 Atualizar' : '💾 Salvar Adaptação'}</button>
                </div>
            </div>
        </div>
    </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

function coletarEdicoesCopiloto() {
    if (!adaptacaoAtual) return null;
    const a = adaptacaoAtual.adaptacao;
    const g = id => document.getElementById(id);
    if (g('adaptTitulo')) a.titulo = g('adaptTitulo').value;
    if (g('adaptInstrucoes')) a.instrucoes_gerais = g('adaptInstrucoes').value;
    if (g('adaptTempo')) a.tempo_sugerido_minutos = parseInt(g('adaptTempo').value) || 30;
    a.exemplo_resolvido = {
        enunciado: g('adaptExemploEnun') ? g('adaptExemploEnun').value : '',
        resposta: g('adaptExemploResp') ? g('adaptExemploResp').value : ''
    };
    (a.questoes || []).forEach((q, i) => {
        if (g('adaptEnun' + i)) q.enunciado = g('adaptEnun' + i).value;
        if (g('adaptPassos' + i)) q.passos = g('adaptPassos' + i).value.split('\n').map(s => s.trim()).filter(Boolean);
        if (g('adaptAlts' + i)) q.alternativas = g('adaptAlts' + i).value.split('\n').map(s => s.trim()).filter(Boolean);
        if (g('adaptResp' + i)) q.resposta_correta = g('adaptResp' + i).value;
        if (g('adaptImg' + i)) q.imagem_sugerida = g('adaptImg' + i).value;
        if (g('adaptDica' + i)) q.dica_visual = g('adaptDica' + i).value;
    });
    return a;
}

async function salvarAdaptacao() {
    if (!adaptacaoAtual) return;
    const a = coletarEdicoesCopiloto();
    const payloadBase = {
        aluno_id: adaptacaoAtual.perfil.aluno_id || null,
        perfil_nee_id: adaptacaoAtual.perfil.id,
        atividade_original: { texto: adaptacaoAtual.original, contexto: adaptacaoAtual.contexto },
        atividade_adaptada: a,
        prompt_usado: adaptacaoAtual.prompt,
        gerado_por: localStorage.getItem('sb_email')
    };
    try {
        toast('💾 Salvando adaptação...', 'info');
        if (adaptacaoAtual.id) {
            const r = await sbFetch('PATCH', '/rest/v1/adaptacoes_geradas?id=eq.' + adaptacaoAtual.id, { atividade_adaptada: a });
            if (!r.ok) throw new Error((await r.json()).message || 'Erro ao atualizar');
            const reg = adaptacoesCache.find(x => x.id === adaptacaoAtual.id);
            if (reg) reg.atividade_adaptada = a;
            toast('✅ Adaptação atualizada!', 'success');
        } else {
            const r = await sbFetch('POST', '/rest/v1/adaptacoes_geradas', payloadBase, 'return=representation');
            if (!r.ok) throw new Error((await r.json()).message || 'Erro ao salvar');
            const novo = await r.json();
            if (novo && novo[0]) { adaptacaoAtual.id = novo[0].id; adaptacoesCache.unshift(novo[0]); }
            toast('✅ Adaptação salva!', 'success');
        }
        fecharModal('modalCoPiloto');
        renderizarAdaptacoesSalvas();
    } catch (e) { toast('❌ ' + e.message, 'error'); }
}

async function regenerarAdaptacao() {
    if (!adaptacaoAtual) return;
    fecharModal('modalCoPiloto');
    toast('🔄 Gerando nova versão com IA...', 'info');
    try {
        const dados = await chamarIaAdaptacao(adaptacaoAtual.perfil, adaptacaoAtual.original, adaptacaoAtual.contexto);
        adaptacaoAtual.adaptacao = dados.adaptacao;
        adaptacaoAtual.prompt = dados.prompt_usado || '';
        abrirModoCopiloto();
        toast('✅ Nova versão gerada!', 'success');
    } catch (e) { toast('❌ ' + e.message, 'error'); abrirModoCopiloto(); }
}

// ========================================================================
// 📚 ADAPTAÇÕES SALVAS (busca, filtro, ordem, abrir, PDF, excluir com desfazer)
// ========================================================================
async function carregarAdaptacoesSalvas() {
    const lista = document.getElementById('listaAdaptacoesSalvas');
    if (!lista) return;
    lista.innerHTML = '<div class="loading">Carregando adaptações...</div>';
    try {
        const email = localStorage.getItem('sb_email');
        const r = await sbFetch('GET', `/rest/v1/adaptacoes_geradas?gerado_por=eq.${email}&order=criado_em.desc`);
        if (!r.ok) throw new Error('Erro ao buscar adaptações');
        adaptacoesCache = await r.json();
        const rp = await sbFetch('GET', '/rest/v1/perfis_nee?select=id,nome_aluno,tipo_nee,aluno_id');
        const perfis = rp.ok ? await rp.json() : [];
        mapaPerfisAdapt = {};
        perfis.forEach(p => { mapaPerfisAdapt[p.id] = p; });
        renderizarAdaptacoesSalvas();
    } catch (e) { lista.innerHTML = '<p style="color:#dc3545;">Erro ao carregar adaptações. ' + escaparHTML(e.message) + '</p>'; }
}

function renderizarAdaptacoesSalvas() {
    const lista = document.getElementById('listaAdaptacoesSalvas');
    if (!lista) return;
    const busca = ((document.getElementById('buscaAdaptacao') || {}).value || '').toLowerCase().trim();
    const tipo = ((document.getElementById('filtroTipoAdapt') || {}).value || '');
    const ordem = ((document.getElementById('ordemAdaptacao') || {}).value || 'recentes');
    let itens = adaptacoesCache.slice();
    itens = itens.filter(reg => {
        const p = perfilDeAdaptacao(reg);
        const titulo = (reg.atividade_adaptada && reg.atividade_adaptada.titulo) || '';
        return (!busca || p.nome_aluno.toLowerCase().includes(busca) || titulo.toLowerCase().includes(busca)) && (!tipo || p.tipo_nee === tipo);
    });
    itens.sort((x, y) => {
        if (ordem === 'antigas') return new Date(x.criado_em) - new Date(y.criado_em);
        if (ordem === 'aluno') return perfilDeAdaptacao(x).nome_aluno.localeCompare(perfilDeAdaptacao(y).nome_aluno, 'pt-BR');
        return new Date(y.criado_em) - new Date(x.criado_em);
    });
    const cont = document.getElementById('contadorAdaptacoes');
    if (cont) cont.textContent = itens.length;
    if (!itens.length) {
        lista.innerHTML = '<div style="text-align:center; padding:30px; color:#888;">📭 Nenhuma adaptação salva ainda.<br><small>Gere uma acima, revise no co-piloto e clique em "Salvar Adaptação".</small></div>';
        return;
    }
    lista.innerHTML = itens.map(reg => {
        const p = perfilDeAdaptacao(reg);
        const a = reg.atividade_adaptada || {};
        const nq = (a.questoes || []).length;
        return `
        <div class="prova-item adapt-item">
            <div class="prova-item-info">
                <strong>${escaparHTML(a.titulo || 'Adaptação sem título')}</strong> ${badgeNEE(p.tipo_nee)}
                <div class="adapt-meta">
                    👤 ${escaparHTML(p.nome_aluno)} • 📝 ${nq} questão(ões) • 🕒 ${formatarDataAdapt(reg.criado_em)}
                    ${a.tempo_sugerido_minutos ? ` • ⏰ ${a.tempo_sugerido_minutos} min` : ''}
                </div>
            </div>
            <div class="adapt-acoes">
                <button class="btn btn-secondary btn-sm" onclick="abrirAdaptacaoSalva('${reg.id}')" title="Revisar/editar">👀 Abrir</button>
                <button class="btn btn-primary btn-sm" onclick="imprimirAdaptacaoSalva('${reg.id}','aluno')" title="PDF do aluno">📄 Aluno</button>
                <button class="btn btn-success btn-sm" onclick="imprimirAdaptacaoSalva('${reg.id}','professor')" title="PDF do professor">📋 Professor</button>
                <button class="btn btn-danger btn-sm" onclick="excluirAdaptacao('${reg.id}')" title="Excluir">🗑️</button>
            </div>
        </div>`;
    }).join('');
}

function abrirAdaptacaoSalva(id) {
    const reg = adaptacoesCache.find(a => a.id === id);
    if (!reg) { toast('❌ Adaptação não encontrada.', 'error'); return; }
    const orig = reg.atividade_original || {};
    adaptacaoAtual = {
        id: reg.id,
        perfil: perfilDeAdaptacao(reg),
        original: orig.texto || '',
        contexto: orig.contexto || {},
        adaptacao: reg.atividade_adaptada || {},
        prompt: reg.prompt_usado || ''
    };
    abrirModoCopiloto();
}

async function excluirAdaptacao(id) {
    const reg = adaptacoesCache.find(a => a.id === id);
    if (!reg) return;
    adaptacoesCache = adaptacoesCache.filter(a => a.id !== id);
    renderizarAdaptacoesSalvas();
    try {
        const r = await sbFetch('DELETE', `/rest/v1/adaptacoes_geradas?id=eq.${id}`);
        if (!r.ok) throw new Error((await r.json()).message || 'Erro ao excluir');
        mostrarUndoAdaptacao(reg);
    } catch (e) {
        adaptacoesCache.unshift(reg);
        renderizarAdaptacoesSalvas();
        toast('❌ Não foi possível excluir: ' + e.message, 'error');
    }
}

function mostrarUndoAdaptacao(reg) {
    removerBarraUndo();
    _undoAdapt = reg;
    const bar = document.createElement('div');
    bar.id = 'barraUndoAdaptacao';
    bar.innerHTML = `<span>🗑️ Adaptação excluída.</span><button onclick="desfazerExclusaoAdaptacao()">↩️ Desfazer (8s)</button>`;
    document.body.appendChild(bar);
    _undoTimer = setTimeout(removerBarraUndo, 8000);
}
function removerBarraUndo() {
    if (_undoTimer) { clearTimeout(_undoTimer); _undoTimer = null; }
    const b = document.getElementById('barraUndoAdaptacao');
    if (b) b.remove();
    _undoAdapt = null;
}
async function desfazerExclusaoAdaptacao() {
    const reg = _undoAdapt;
    removerBarraUndo();
    if (!reg) return;
    try {
        const r = await sbFetch('POST', '/rest/v1/adaptacoes_geradas', reg);
        if (!r.ok) throw new Error((await r.json()).message || 'Erro ao restaurar');
        adaptacoesCache.unshift(reg);
        renderizarAdaptacoesSalvas();
        toast('✅ Adaptação restaurada!', 'success');
    } catch (e) { toast('❌ Erro ao restaurar: ' + e.message, 'error'); }
}

// ========================================================================
// 📄 PDF ADAPTADO NEE (fonte 14pt, passos, exemplo, espaço para figura)
// ========================================================================
function montarHTMLAdaptacaoNEE(a, perfil, contexto, modo) {
    const questoes = a.questoes || [];
    const n = questoes.length;
    const tempo = a.tempo_sugerido_minutos || 30;
    const prof = modo === 'professor';
    let h = '<div class="nee-folha">';
    h += `<div class="nee-cabecalho">
        <div class="nee-selo">${prof ? '📋 VERSÃO DO PROFESSOR — GABARITO' : '🧩 ATIVIDADE ADAPTADA'}</div>
        <h1>${escaparHTML(a.titulo || 'Atividade Adaptada')}</h1>
        <div class="nee-meta">
            <span><strong>Aluno(a):</strong> ${escaparHTML(perfil.nome_aluno || '')}</span>
            <span><strong>Disciplina:</strong> ${escaparHTML(contexto.disciplina || '')}</span>
            <span><strong>Data:</strong> ${prof ? new Date().toLocaleDateString('pt-BR') : '____/____/______'}</span>
        </div>
        ${contexto.tema ? `<div class="nee-tema">Tema: ${escaparHTML(contexto.tema)}${contexto.habilidade ? ' • ' + escaparHTML(contexto.habilidade) : ''}</div>` : ''}
    </div>`;
    h += `<div class="nee-previsibilidade">📌 Esta atividade tem <strong>${n} ${n === 1 ? 'questão' : 'questões'}</strong>. Faça uma de cada vez, com calma. ⏰ Tempo sugerido: <strong>${tempo} minutos</strong>.</div>`;
    if (a.instrucoes_gerais) h += `<div class="nee-instrucoes"><strong>Instruções:</strong><br>${nl2br(escaparHTML(a.instrucoes_gerais))}</div>`;
    if (a.exemplo_resolvido && (a.exemplo_resolvido.enunciado || a.exemplo_resolvido.resposta)) {
        h += `<div class="nee-exemplo">
            <div class="nee-exemplo-titulo">💡 EXEMPLO RESOLVIDO — veja antes de começar</div>
            <div>${nl2br(escaparHTML(a.exemplo_resolvido.enunciado || ''))}</div>
            <div class="nee-exemplo-resp"><strong>Resposta:</strong> ${nl2br(escaparHTML(a.exemplo_resolvido.resposta || ''))}</div>
        </div>`;
    }
    questoes.forEach((q, i) => {
        const num = q.numero || (i + 1);
        h += `<div class="nee-questao">
            <div class="nee-q-topo">
                <span class="nee-q-num">${num}</span><span class="nee-q-label">QUESTÃO ${num}</span>
                ${prof && q.resposta_correta ? `<span class="nee-gabarito">✅ Resposta: ${escaparHTML(q.resposta_correta)}</span>` : ''}
            </div>
            <div class="nee-enunciado">${nl2br(escaparHTML(q.enunciado || ''))}</div>`;
        if (q.imagem_sugerida) {
            h += prof
                ? `<div class="nee-img-sugestao">🖼️ <strong>Imagem sugerida:</strong> ${escaparHTML(q.imagem_sugerida)}</div>`
                : `<div class="nee-img-espaco"><div class="nee-img-icone">🖼️</div><div class="nee-img-desc">${escaparHTML(q.imagem_sugerida)}</div><div class="nee-img-nota">(Espaço para a figura — o professor irá inserir)</div></div>`;
        }
        if (q.passos && q.passos.length) {
            h += `<div class="nee-passos"><strong>Passo a passo:</strong><ol>${q.passos.map(p => `<li>${nl2br(escaparHTML(p))}</li>`).join('')}</ol></div>`;
        }
        if (q.alternativas && q.alternativas.length) {
            h += `<div class="nee-alternativas">${q.alternativas.map((alt, j) => {
                const m = String(alt).match(/^\s*([A-Ea-e])\s*\)/);
                const letra = m ? m[1].toUpperCase() : String.fromCharCode(65 + j);
                const correta = prof && q.resposta_correta && String(q.resposta_correta).toUpperCase() === letra;
                const textoAlt = String(alt).replace(/^\s*[A-Ea-e]\s*\)\s*/, '');
                return `<div class="nee-alt${correta ? ' correta' : ''}"><span class="nee-alt-letra">${letra}</span><span class="nee-alt-texto">${nl2br(escaparHTML(textoAlt))}</span>${correta ? '<span class="nee-alt-check">✅</span>' : ''}</div>`;
            }).join('')}</div>`;
            if (!prof) h += '<div class="nee-marque">✏️ Circule a alternativa correta.</div>';
        } else if (!prof) {
            h += '<div class="nee-resposta-aluno"><div class="nee-resposta-label">✍️ Minha resposta:</div><div class="nee-linhas"></div></div>';
        }
        if (q.dica_visual) h += `<div class="nee-dica">💡 <strong>Dica:</strong> ${nl2br(escaparHTML(q.dica_visual))}</div>`;
        h += '</div>';
    });
    if (prof && a.estrategias_aplicadas && a.estrategias_aplicadas.length) {
        h += `<div class="nee-estrategias"><strong>🧩 Estratégias aplicadas nesta adaptação:</strong><ul>${a.estrategias_aplicadas.map(e => `<li>${escaparHTML(e)}</li>`).join('')}</ul></div>`;
    }
    h += `<div class="nee-rodape">Módulo de Inclusão • OMR Sistema 2.0 • Adaptada para ${escaparHTML(perfil.tipo_nee || 'NEE')}${prof ? ' • Uso do professor' : ''}</div>`;
    h += '</div>';
    return h;
}

const CSS_IMPRESSAO_NEE = `
@media screen {
    #container-impressao-nee { position:fixed; inset:0; background:#eef1f4; z-index:99999; overflow-y:auto; padding:28px 16px; box-sizing:border-box; }
    #container-impressao-nee::before { content:'🧩 Atividade adaptada pronta — abrindo impressão...'; display:block; max-width:820px; margin:0 auto 16px; text-align:center; padding:12px; background:linear-gradient(135deg,#6a1b9a,#008080); color:#fff; font-weight:700; border-radius:10px; font-family:Arial,sans-serif; }
    #container-impressao-nee .nee-folha { max-width:820px; margin:0 auto; background:#fff; padding:34px 38px; border-radius:12px; box-shadow:0 10px 40px rgba(0,0,0,.18); }
}
@media print {
    body > *:not(#container-impressao-nee) { display:none !important; }
    #container-impressao-nee { position:static !important; background:#fff !important; padding:0 !important; overflow:visible !important; }
    #container-impressao-nee::before { display:none !important; }
    #container-impressao-nee .nee-folha { max-width:none; margin:0; padding:0; border-radius:0; box-shadow:none; }
    @page { size:A4; margin:15mm; }
    .nee-questao, .nee-exemplo { page-break-inside:avoid; break-inside:avoid; }
    * { -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
}
#container-impressao-nee { font-family:Arial, Verdana, sans-serif; color:#111; font-size:14pt; line-height:1.6; }
#container-impressao-nee h1 { font-size:20pt; margin:6px 0; color:#4a148c; }
#container-impressao-nee .nee-cabecalho { border-bottom:3px solid #6a1b9a; padding-bottom:12px; margin-bottom:16px; }
#container-impressao-nee .nee-selo { display:inline-block; background:#6a1b9a; color:#fff; font-size:11pt; font-weight:700; padding:4px 12px; border-radius:6px; letter-spacing:.5px; }
#container-impressao-nee .nee-meta { display:flex; flex-wrap:wrap; gap:8px 24px; font-size:12pt; margin-top:8px; }
#container-impressao-nee .nee-tema { font-size:12pt; color:#444; margin-top:6px; }
#container-impressao-nee .nee-previsibilidade { background:#e3f2fd; border:2px solid #1565c0; border-radius:10px; padding:12px 16px; margin-bottom:14px; font-size:13pt; }
#container-impressao-nee .nee-instrucoes { background:#f5f5f5; border-left:5px solid #008080; padding:10px 14px; margin-bottom:16px; font-size:13pt; }
#container-impressao-nee .nee-exemplo { background:#fff8e1; border:2px solid #f0b429; border-radius:10px; padding:14px 16px; margin-bottom:20px; }
#container-impressao-nee .nee-exemplo-titulo { font-weight:700; color:#8a5a00; margin-bottom:8px; font-size:13pt; }
#container-impressao-nee .nee-exemplo-resp { margin-top:8px; color:#1b7f3b; }
#container-impressao-nee .nee-questao { border:2px solid #444; border-radius:10px; padding:16px 18px; margin-bottom:20px; background:#fff; }
#container-impressao-nee .nee-q-topo { display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap; }
#container-impressao-nee .nee-q-num { width:34px; height:34px; border-radius:50%; background:#6a1b9a; color:#fff; font-weight:700; display:flex; align-items:center; justify-content:center; font-size:16pt; flex-shrink:0; }
#container-impressao-nee .nee-q-label { font-weight:700; font-size:13pt; color:#4a148c; letter-spacing:.5px; }
#container-impressao-nee .nee-gabarito { margin-left:auto; background:#e8f5e9; color:#1b7f3b; font-weight:700; padding:4px 10px; border-radius:6px; font-size:12pt; }
#container-impressao-nee .nee-enunciado { margin-bottom:12px; }
#container-impressao-nee .nee-img-espaco { border:2px dashed #999; border-radius:10px; padding:18px; text-align:center; margin:12px 0; background:#fafafa; }
#container-impressao-nee .nee-img-icone { font-size:26pt; }
#container-impressao-nee .nee-img-desc { font-size:12pt; color:#333; margin-top:6px; }
#container-impressao-nee .nee-img-nota { font-size:10pt; color:#777; margin-top:4px; font-style:italic; }
#container-impressao-nee .nee-img-sugestao { background:#f3e5f5; border-left:5px solid #6a1b9a; padding:8px 12px; margin:10px 0; font-size:12pt; }
#container-impressao-nee .nee-passos { background:#e0f2f1; border-radius:8px; padding:10px 14px; margin:12px 0; font-size:13pt; }
#container-impressao-nee .nee-passos ol { margin:6px 0 0 22px; }
#container-impressao-nee .nee-passos li { margin-bottom:6px; }
#container-impressao-nee .nee-alternativas { margin:12px 0; }
#container-impressao-nee .nee-alt { display:flex; align-items:flex-start; gap:12px; padding:8px 10px; margin-bottom:8px; border:1px solid #bbb; border-radius:8px; font-size:13pt; }
#container-impressao-nee .nee-alt.correta { border-color:#1b7f3b; background:#e8f5e9; }
#container-impressao-nee .nee-alt-letra { width:30px; height:30px; border:2px solid #6a1b9a; border-radius:6px; display:flex; align-items:center; justify-content:center; font-weight:700; color:#6a1b9a; flex-shrink:0; }
#container-impressao-nee .nee-alt.correta .nee-alt-letra { border-color:#1b7f3b; color:#1b7f3b; }
#container-impressao-nee .nee-alt-texto { flex:1; }
#container-impressao-nee .nee-alt-check { color:#1b7f3b; font-weight:700; }
#container-impressao-nee .nee-marque { font-size:12pt; color:#555; font-style:italic; margin-top:6px; }
#container-impressao-nee .nee-resposta-aluno { margin-top:14px; }
#container-impressao-nee .nee-resposta-label { font-weight:700; font-size:12pt; margin-bottom:6px; color:#4a148c; }
#container-impressao-nee .nee-linhas { height:120px; border:1px solid #999; border-radius:8px; background-image:repeating-linear-gradient(to bottom, transparent 0, transparent 31px, #ccc 32px); }
#container-impressao-nee .nee-dica { background:#fffde7; border-left:5px solid #f0b429; padding:8px 12px; margin-top:12px; font-size:12pt; }
#container-impressao-nee .nee-estrategias { background:#f3e5f5; border:2px solid #6a1b9a; border-radius:10px; padding:12px 16px; margin-top:10px; font-size:12pt; }
#container-impressao-nee .nee-rodape { margin-top:24px; padding-top:10px; border-top:1px solid #ccc; font-size:10pt; color:#777; text-align:center; }
`;

function executarImpressaoNEE(html) {
    ['container-impressao-nee', 'style-impressao-nee'].forEach(id => { const el = document.getElementById(id); if (el) el.remove(); });
    const c = document.createElement('div');
    c.id = 'container-impressao-nee';
    c.innerHTML = html;
    const s = document.createElement('style');
    s.id = 'style-impressao-nee';
    s.textContent = CSS_IMPRESSAO_NEE;
    document.head.appendChild(s);
    document.body.appendChild(c);
    setTimeout(() => { window.print(); setTimeout(() => { c.remove(); s.remove(); }, 1200); }, 700);
}

function imprimirAdaptacaoSalva(id, modo) {
    const reg = adaptacoesCache.find(a => a.id === id);
    if (!reg) { toast('❌ Adaptação não encontrada.', 'error'); return; }
    executarImpressaoNEE(montarHTMLAdaptacaoNEE(reg.atividade_adaptada || {}, perfilDeAdaptacao(reg), (reg.atividade_original || {}).contexto || {}, modo));
}

function imprimirAdaptacaoAtual(modo) {
    if (!adaptacaoAtual) return;
    const a = coletarEdicoesCopiloto();
    executarImpressaoNEE(montarHTMLAdaptacaoNEE(a, adaptacaoAtual.perfil, adaptacaoAtual.contexto, modo));
}

// ========================================================================
// 🧩 CARREGAR PERFIS NEE (TURMAS + PERFIS EXISTENTES)
// ========================================================================
async function carregarPerfisNEE() {
    console.log('🧩 [INCLUSÃO] Carregando tela de perfis NEE...');

    const selectTurma = document.getElementById('selTurmaNEE');
    const listaPerfis = document.getElementById('listaPerfisNEE');

    if (!selectTurma) {
        console.error('❌ [INCLUSÃO] Select selTurmaNEE não encontrado!');
        return;
    }

    // ====================================================================
    // 1. CARREGAR TURMAS
    // ====================================================================
    selectTurma.innerHTML = '<option value="">⏳ Carregando turmas...</option>';
    const email = localStorage.getItem('sb_email');

    try {
        const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const resultado = await response.json();

        selectTurma.innerHTML = '<option value="">-- Selecione a turma --</option>';

        if (resultado.sucesso && resultado.turmas) {
            resultado.turmas.forEach(turma => {
                const option = document.createElement('option');
                option.value = turma.id;
                option.textContent = turma.nome;
                selectTurma.appendChild(option);
            });
            console.log(`✅ [INCLUSÃO] ${resultado.turmas.length} turmas carregadas`);
        }
    } catch (e) {
        console.error('❌ [INCLUSÃO] Erro ao carregar turmas:', e);
        selectTurma.innerHTML = '<option value="">Erro de conexão</option>';
    }

    // ====================================================================
    // 2. CARREGAR PERFIS NEE EXISTENTES
    // ====================================================================
    if (listaPerfis) {
        listaPerfis.innerHTML = '<p style="text-align: center; color: #888;">⏳ Carregando perfis...</p>';

        try {
            const professorId = getUsuarioLogadoId();

            const { data: perfis, error } = await supabase
                .from('perfis_nee')
                .select('*')
                .eq('professor_id', professorId)
                .order('criado_em', { ascending: false });

            if (error) throw error;

            if (perfis && perfis.length > 0) {
                let html = '';
                perfis.forEach(perfil => {
                    const nivelCor = perfil.nivel_suporte <= 2 ? '#d1fae5' :
                        perfil.nivel_suporte <= 3 ? '#fef3c7' : '#fee2e2';
                    const nivelTexto = perfil.nivel_suporte <= 2 ? '#065f46' :
                        perfil.nivel_suporte <= 3 ? '#92400e' : '#991b1b';

                    // ✅ estratégias agora são arrays JSON
                    const estrategiasPref = Array.isArray(perfil.estrategias_preferenciais)
                        ? perfil.estrategias_preferenciais.join(', ')
                        : (perfil.estrategias_preferenciais || '');

                    html += `
                    <div style="background: #f9fafb; padding: 12px; border-radius: 8px; margin-bottom: 10px; border-left: 4px solid ${nivelCor};">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <strong style="font-size: 14px;">👤 ${perfil.nome_aluno || 'Aluno não identificado'}</strong>
                                <span style="background: ${nivelCor}; color: ${nivelTexto}; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 8px;">
                                    ${perfil.tipo_nee || 'NEE'} - Nível ${perfil.nivel_suporte || '?'}
                                </span>
                            </div>
                            <div style="display: flex; gap: 6px;">
                                <button class="btn btn-sm btn-secondary" onclick="editarPerfilNEE('${perfil.id}')">✏️ Editar</button>
                                <button class="btn btn-sm" style="background: #ef4444; color: white;" onclick="excluirPerfilNEE('${perfil.id}')">🗑️ Excluir</button>
                            </div>
                        </div>
                        ${estrategiasPref ? `<div style="font-size: 12px; color: #4b5563; margin-top: 6px;">✅ Estratégias: ${estrategiasPref}</div>` : ''}
                        ${perfil.observacoes_geral ? `<div style="font-size: 12px; color: #6b7280; margin-top: 4px;">📝 ${perfil.observacoes_geral}</div>` : ''}
                    </div>`;
                });

                listaPerfis.innerHTML = html;
                console.log(`✅ [INCLUSÃO] ${perfis.length} perfis carregados`);
            } else {
                listaPerfis.innerHTML = '<p style="text-align: center; color: #888; padding: 20px;">Nenhum perfil NEE cadastrado ainda.</p>';
            }
        } catch (e) {
            console.error('❌ [INCLUSÃO] Erro ao carregar perfis:', e);
            listaPerfis.innerHTML = '<p style="text-align: center; color: #dc3545;">Erro ao carregar perfis.</p>';
        }
    }
}

// ========================================================================
// 👤 CARREGAR ALUNOS DA TURMA SELECIONADA (CORRIGIDO - nome_completo)
// ========================================================================
async function carregarAlunosNEE() {
    const turmaId = parseInt(document.getElementById('selTurmaNEE').value);
    const selectAluno = document.getElementById('selAlunoNEE');

    if (!selectAluno) return;

    if (!turmaId) {
        selectAluno.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
        return;
    }

    selectAluno.innerHTML = '<option value="">⏳ Carregando alunos...</option>';

    try {
        // ✅ CORREÇÃO: usar 'nome_completo' e 'id_turma'
        const { data: alunos, error } = await supabase
            .from('alunos')
            .select('id, nome_completo')
            .eq('id_turma', turmaId)
            .order('nome_completo', { ascending: true });

        if (error) {
            console.error('❌ [INCLUSÃO] Erro Supabase:', error);
            throw error;
        }

        selectAluno.innerHTML = '<option value="">-- Selecione o aluno --</option>';

        if (alunos && alunos.length > 0) {
            alunos.forEach(aluno => {
                const option = document.createElement('option');
                option.value = aluno.id;
                option.textContent = aluno.nome_completo;
                selectAluno.appendChild(option);
            });
            console.log(`✅ [INCLUSÃO] ${alunos.length} alunos carregados`);
        } else {
            selectAluno.innerHTML = '<option value="">Nenhum aluno nesta turma</option>';
        }
    } catch (e) {
        console.error('❌ [INCLUSÃO] Erro ao carregar alunos:', e);
        selectAluno.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// ✏️ EDITAR PERFIL NEE
// ========================================================================
async function editarPerfilNEE(perfilId) {
    try {
        const { data: perfil, error } = await supabase
            .from('perfis_nee')
            .select('*')
            .eq('id', perfilId)
            .single();

        if (error) throw error;

        if (perfil) {
            document.getElementById('selTurmaNEE').value = perfil.turma_id || '';
            await carregarAlunosNEE();
            document.getElementById('selAlunoNEE').value = perfil.aluno_id || '';
            document.getElementById('tipoNEE').value = perfil.tipo_nee || 'TEA';
            document.getElementById('nivelSuporte').value = perfil.nivel_suporte || 3;
            document.getElementById('tempoAdicional').value = perfil.tempo_adicional_minutos || 10;
            document.getElementById('observacoesNEE').value = perfil.observacoes_geral || '';

            // ✅ Marca estratégias (agora são arrays JSON)
            const prefs = Array.isArray(perfil.estrategias_preferenciais)
                ? perfil.estrategias_preferenciais
                : [];
            document.querySelectorAll('.estrategia-pref').forEach(cb => {
                cb.checked = prefs.includes(cb.value);
            });

            const evitar = Array.isArray(perfil.estrategias_evitar)
                ? perfil.estrategias_evitar
                : [];
            document.querySelectorAll('.estrategia-evitar').forEach(cb => {
                cb.checked = evitar.includes(cb.value);
            });

            toast('📂 Perfil carregado para edição!', 'info');
        }
    } catch (e) {
        console.error('❌ [INCLUSÃO] Erro ao carregar perfil:', e);
        toast('Erro ao carregar perfil: ' + e.message, 'error');
    }
}

// ========================================================================
// 🗑️ EXCLUIR PERFIL NEE
// ========================================================================
async function excluirPerfilNEE(perfilId) {
    if (!confirm('Tem certeza que deseja excluir este perfil NEE?')) return;

    try {
        const { error } = await supabase
            .from('perfis_nee')
            .delete()
            .eq('id', perfilId);

        if (error) throw error;

        toast('🗑️ Perfil excluído com sucesso!', 'success');
        await carregarPerfisNEE();

    } catch (e) {
        console.error('❌ [INCLUSÃO] Erro ao excluir perfil:', e);
        toast('Erro ao excluir: ' + e.message, 'error');
    }
}

// ========================================================================
// 👤 CARREGAR ALUNOS COM PERFIL NEE NO SELECT DE ADAPTAÇÃO
// ========================================================================
async function carregarAlunosAdaptacao() {
    console.log('🔍 [ADAPTACAO] === INÍCIO carregarAlunosAdaptacao ===');

    const select = document.getElementById('selPerfilAdaptacao');
    if (!select) {
        console.error('❌ [ADAPTACAO] Select selPerfilAdaptacao não encontrado!');
        return;
    }

    select.innerHTML = '<option value="">⏳ Carregando alunos com NEE...</option>';

    try {
        const professorId = getUsuarioLogadoId();
        console.log('🔍 [ADAPTACAO] Professor ID:', professorId);

        // 1. Busca os perfis NEE deste professor
        const { data: perfis, error: errorPerfis } = await supabase
            .from('perfis_nee')
            .select('id, aluno_id, tipo_nee, nivel_suporte')
            .eq('professor_id', professorId);

        if (errorPerfis) throw errorPerfis;

        console.log('🔍 [ADAPTACAO] Perfis encontrados:', perfis?.length || 0);

        if (!perfis || perfis.length === 0) {
            select.innerHTML = '<option value="">Nenhum aluno com perfil NEE cadastrado</option>';
            return;
        }

        // 2. Pega os IDs dos alunos e cria um mapa de perfis
        const alunoIds = perfis.map(p => p.aluno_id).filter(id => id);
        const mapaPerfis = {};
        perfis.forEach(p => {
            mapaPerfis[p.aluno_id] = {
                tipo: p.tipo_nee || 'NEE',
                nivel: p.nivel_suporte || '?'
            };
        });

        // 3. Busca os nomes REAIS na tabela alunos
        const { data: alunos, error: errorAlunos } = await supabase
            .from('alunos')
            .select('id, nome_completo')
            .in('id', alunoIds)
            .order('nome_completo', { ascending: true });

        if (errorAlunos) throw errorAlunos;

        select.innerHTML = '<option value="">-- Selecione o aluno --</option>';

        if (alunos && alunos.length > 0) {
            alunos.forEach(aluno => {
                const perfil = mapaPerfis[aluno.id];
                if (perfil) {
                    const option = document.createElement('option');
                    option.value = aluno.id;
                    option.textContent = `${aluno.nome_completo} (${perfil.tipo} - Nível ${perfil.nivel})`;
                    option.dataset.tipoNee = perfil.tipo;
                    option.dataset.nivelSuporte = perfil.nivel;
                    select.appendChild(option);
                }
            });
            console.log(`✅ [ADAPTACAO] ${alunos.length} alunos com NEE carregados`);
        } else {
            select.innerHTML = '<option value="">Nenhum aluno encontrado</option>';
        }
    } catch (e) {
        console.error('❌ [ADAPTACAO] Erro ao carregar alunos com NEE:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 🧩 COLABORAÇÃO AEE (SALA REGULAR + AEE)
// ========================================================================
var filtroAEEAtual = 'meus';
var casoAEEAtualId = null;

async function carregarCasosAEE() {
    console.log('🧩 [AEE] Carregando casos...');
    const container = document.getElementById('listaCasosAEEContainer');
    if (!container) { console.error('❌ [AEE] Container não encontrado'); return; }

    container.innerHTML = '<p style="text-align:center; color:#666;">⏳ Carregando...</p>';
    const meuId = localStorage.getItem('sb_uid');
    if (!meuId) { console.error('❌ [AEE] Sem ID'); return; }

    try {
        // ETAPA 1: casos SEM join
        console.log('🧩 [AEE] Etapa 1: buscando casos...');
        const { data: casos, error } = await supabase
            .from('aee_casos')
            .select('*')
            .or(`professor_regular_id.eq.${meuId},professor_aee_id.eq.${meuId},criado_por.eq.${meuId}`)
            .order('created_at', { ascending: false });

        if (error) { console.error('❌ [AEE] Erro casos:', error.message); container.innerHTML = '<p style="color:#dc3545;">❌ ' + error.message + '</p>'; return; }
        console.log('🧩 [AEE] Etapa 1 OK:', casos?.length || 0, 'casos');

        // ETAPA 2: nomes de alunos e turmas em memória
        console.log('🧩 [AEE] Etapa 2: buscando nomes...');
        const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
        const { data: turmas } = await supabase.from('turmas').select('id, nome');
        const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);
        const mapaTurmas = {}; (turmas || []).forEach(t => mapaTurmas[t.id] = t.nome);

        const filtrados = (casos || []).filter(c => {
            const ehRegular = c.professor_regular_id === meuId;
            const ehAEE = c.professor_aee_id === meuId;
            const concluido = c.status_global === 'concluido';
            const minhaAprov = ehRegular ? c.aprovacao_regular : c.aprovacao_aee;
            const aprovOutro = ehRegular ? c.aprovacao_aee : c.aprovacao_regular;
            if (filtroAEEAtual === 'concluidos') return concluido;
            if (filtroAEEAtual === 'aguardando') return !concluido && !minhaAprov && aprovOutro;
            return !concluido && (ehRegular || ehAEE);
        });

        if (filtrados.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhum caso nesta categoria. Clique em "➕ Novo Caso AEE".</p>';
            console.log('✅ [AEE] 0 casos exibidos');
            return;
        }

        container.innerHTML = filtrados.map(c => {
            const nome = mapaAlunos[c.aluno_id] || 'Aluno #' + c.aluno_id;
            const turma = mapaTurmas[c.turma_id] || '?';
            const statusCor = c.status_global === 'concluido' ? '#10b981' : (c.status_global === 'em_andamento' ? '#f59e0b' : '#3b82f6');
            return '<div style="display:flex; justify-content:space-between; align-items:center; padding:15px; border-bottom:1px solid #eee; cursor:pointer;" onclick="abrirDetalhesAEE(\'' + c.id + '\')">' +
                '<div><strong style="font-size:16px;">' + nome + '</strong><div style="color:#666; font-size:13px;">🏫 ' + turma + ' | 🧩 ' + (c.tipo_nee || 'NEE não informada') + '</div></div>' +
                '<div style="text-align:right;"><span style="background:' + statusCor + '; color:white; padding:4px 8px; border-radius:12px; font-size:11px;">' + c.status_global.replace('_', ' ').toUpperCase() + '</span><div style="font-size:11px; color:#999; margin-top:4px;">Clique para abrir ➔</div></div>' +
                '</div>';
        }).join('');

        console.log('✅ [AEE] ' + filtrados.length + ' casos exibidos');
    } catch (e) {
        console.error('❌ [AEE] Erro geral:', e);
        container.innerHTML = '<p style="color:#dc3545;">❌ ' + e.message + '</p>';
    }
}

function filtrarAEE(filtro) {
    filtroAEEAtual = filtro;
    ['meus', 'aguardando', 'concluidos'].forEach(f => {
        const btn = document.getElementById('abaAEE_' + f);
        if (btn) {
            btn.style.background = f === filtro ? '#4A148C' : '#e5e7eb';
            btn.style.color = f === filtro ? 'white' : '#333';
        }
    });
    carregarCasosAEE();
}

async function abrirModalNovoCasoAEE() {
    console.log('➕ [AEE] Abrindo modal novo caso...');
    try {
        // Mostra o modal PRIMEIRO (não deixa travar atrás de query)
        document.getElementById('modalNovoCasoAEE').style.display = 'block';
        document.getElementById('casoAEEId').value = '';
        document.getElementById('casoAEEObs').value = '';
        document.getElementById('casoAEEAluno').innerHTML = '<option value="">Selecione a turma primeiro...</option>';

        // Carrega turmas
        const { data: turmas, error: errT } = await supabase.from('turmas').select('id, nome').order('nome');
        if (errT) console.warn('⚠️ [AEE] Erro turmas:', errT.message);
        const selTurma = document.getElementById('casoAEETurma');
        selTurma.innerHTML = '<option value="">Selecione a turma...</option>' +
            (turmas || []).map(t => '<option value="' + t.id + '">' + t.nome + '</option>').join('');

        // Carrega professores (tenta colunas flexíveis)
        const selProf = document.getElementById('casoAEEProfessor');
        selProf.innerHTML = '<option value="">Carregando...</option>';
        const { data: profs, error: errP } = await supabase.from('perfis').select('*');
        if (errP) console.warn('⚠️ [AEE] Erro perfis:', errP.message);
        selProf.innerHTML = '<option value="">Selecione o professor AEE...</option>' +
            (profs || []).map(p => '<option value="' + p.id + '">' + (p.nome_completo || p.nome || p.email || p.id) + '</option>').join('');

        console.log('✅ [AEE] Modal aberto! Turmas:', turmas?.length, '| Profs:', profs?.length);
    } catch (e) {
        console.error('❌ [AEE] Erro ao abrir modal:', e);
        alert('❌ Erro: ' + e.message);
    }
}

async function carregarAlunosAEE() {
    const turmaId = document.getElementById('casoAEETurma').value;
    const selAluno = document.getElementById('casoAEEAluno');
    if (!turmaId) {
        selAluno.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
        return;
    }

    // Busca alunos da turma que têm perfil NEE
    const { data: perfisNEE } = await supabase.from('perfis_nee').select('aluno_id').eq('turma_id', turmaId);
    const idsAlunosNEE = (perfisNEE || []).map(p => p.aluno_id);

    if (idsAlunosNEE.length === 0) {
        selAluno.innerHTML = '<option value="">Nenhum aluno com perfil NEE nesta turma</option>';
        return;
    }

    const { data: alunos } = await supabase.from('alunos').select('id, nome_completo').in('id', idsAlunosNEE).order('nome_completo');
    selAluno.innerHTML = '<option value="">Selecione o aluno...</option>' + (alunos || []).map(a => '<option value="' + a.id + '">' + a.nome_completo + '</option>').join('');
}

async function salvarCasoAEE() {
    const alunoId = document.getElementById('casoAEEAluno').value;
    const turmaId = document.getElementById('casoAEETurma').value;
    const tipoNEE = document.getElementById('casoAEETipoNEE').value;
    const profAEEId = document.getElementById('casoAEEProfessor').value;
    const obs = document.getElementById('casoAEEObs').value;
    const meuId = localStorage.getItem('sb_uid');

    if (!alunoId || !turmaId || !tipoNEE || !profAEEId) {
        alert('⚠️ Preencha todos os campos obrigatórios!');
        return;
    }

    const dados = {
        aluno_id: parseInt(alunoId),
        turma_id: parseInt(turmaId),
        professor_regular_id: meuId,
        professor_aee_id: profAEEId,
        tipo_nee: tipoNEE,
        observacoes_iniciais: obs,
        criado_por: meuId,
        status_global: 'aberto'
    };

    try {
        const { error } = await supabase.from('aee_casos').insert([dados]);
        if (error) throw error;

        alert('✅ Caso AEE criado!');
        fecharModalNovoCasoAEE();
        carregarCasosAEE();
    } catch (e) {
        alert('❌ Erro: ' + e.message);
    }
}

function fecharModalNovoCasoAEE() {
    document.getElementById('modalNovoCasoAEE').style.display = 'none';
}

async function abrirDetalhesAEE(casoId) {
    console.log('🧩 [AEE] Abrindo caso:', casoId);
    casoAEEAtualId = casoId;

    try {
        const { data: caso, error } = await supabase
            .from('aee_casos')
            .select('*')
            .eq('id', casoId)
            .single();
        if (error || !caso) { alert('❌ Caso não encontrado'); return; }

        // Nomes em memória (sem JOIN)
        const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
        const { data: turmas } = await supabase.from('turmas').select('id, nome');
        const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);
        const mapaTurmas = {}; (turmas || []).forEach(t => mapaTurmas[t.id] = t.nome);
        const nomeAluno = mapaAlunos[caso.aluno_id] || 'Aluno';
        const nomeTurma = mapaTurmas[caso.turma_id] || '?';

        document.getElementById('modalAEETitulo').textContent = 'Caso: ' + nomeAluno;
        document.getElementById('modalAEESubtitulo').textContent = 'Turma: ' + nomeTurma + ' | 🧩 ' + (caso.tipo_nee || '-');
        document.getElementById('modalAEEInfo').innerHTML =
            '<strong>📝 Observações:</strong> ' + (caso.observacoes_iniciais || 'Nenhuma observação inicial.') +
            '<div style="margin-top:8px; font-size:12px; color:#666;">👩‍🏫 Regular: ' + (caso.professor_regular_id === localStorage.getItem('sb_uid') ? 'Você' : 'Outro') +
            ' | 🧑‍🏫 AEE: ' + (caso.professor_aee_id === localStorage.getItem('sb_uid') ? 'Você' : 'Outro') + '</div>';

        // Chat
        const { data: comentarios } = await supabase
            .from('aee_comentarios').select('*').eq('caso_id', casoId)
            .order('created_at', { ascending: true });
        const meuId = localStorage.getItem('sb_uid');
        const chatDiv = document.getElementById('modalAEEChat');
        if (!comentarios || comentarios.length === 0) {
            chatDiv.innerHTML = '<p style="text-align:center; color:#999;">Nenhuma mensagem ainda. Seja o primeiro a comentar!</p>';
        } else {
            chatDiv.innerHTML = comentarios.map(c => {
                const ehMeu = c.autor_id === meuId;
                const bg = ehMeu ? '#e0e7ff' : '#f3f4f6';
                const align = ehMeu ? 'flex-end' : 'flex-start';
                const autor = c.autor_tipo === 'regular' ? '👩‍🏫 Sala Regular' : '🧑‍🏫 AEE';
                return '<div style="display:flex; flex-direction:column; align-items:' + align + '; margin-bottom:10px;">' +
                    '<small style="color:#666; margin-bottom:2px;">' + autor + ' • ' + new Date(c.created_at).toLocaleString('pt-BR') + '</small>' +
                    '<div style="background:' + bg + '; padding:10px 14px; border-radius:12px; max-width:80%;">' + c.mensagem + '</div>' +
                    '</div>';
            }).join('');
        }

        // Aprovação
        const ehRegular = caso.professor_regular_id === meuId;
        const areaAprov = document.getElementById('modalAEEAprovacao');
        if (caso.status_global === 'concluido') {
            areaAprov.innerHTML = '<span style="color:#10b981; font-weight:bold;">✅ Caso Encerrado</span>';
        } else {
            const jaAprov = ehRegular ? caso.aprovacao_regular : caso.aprovacao_aee;
            const cor = ehRegular ? '#3b82f6' : '#8b5cf6';
            areaAprov.innerHTML = '<button onclick="aprovarAEE(\'' + (ehRegular ? 'regular' : 'aee') + '\')" ' +
                (jaAprov ? 'disabled style="background:#10b981; color:white; border:none; padding:10px 20px; border-radius:6px; cursor:not-allowed;"'
                    : 'style="background:' + cor + '; color:white; border:none; padding:10px 20px; border-radius:6px; cursor:pointer;"') + '>' +
                (jaAprov ? '✅ Aprovado' : '✔️ Concordo em encerrar') + '</button>';
        }

        // 📋 PEI — CHAMADA NO FINAL (o elo que faltava!)
        carregarPEIsDoCaso(casoId);

        // ♿ Botão da Biblioteca (injetado no chat se não existir)
        if (!document.getElementById('btnBibliotecaAEE')) {
            const btn = document.createElement('button');
            btn.id = 'btnBibliotecaAEE';
            btn.textContent = '♿ Biblioteca de Recursos';
            btn.onclick = abrirBibliotecaAEE;
            btn.style.cssText = 'padding:8px 16px; background:#f59e0b; color:white; border:none; border-radius:6px; cursor:pointer; font-weight:bold; font-size:13px; margin-top:10px;';
            document.getElementById('modalAEEChat').parentNode.insertBefore(btn, document.getElementById('modalAEEMensagem').parentNode);
        }
        document.getElementById('modalDetalhesAEE').style.display = 'block';
    } catch (e) {
        console.error('❌ [AEE] Erro ao abrir:', e);
        alert('❌ ' + e.message);
    }
}

async function enviarMensagemAEE() {
    const msg = document.getElementById('modalAEEMensagem').value.trim();
    if (!msg) return;

    const meuId = localStorage.getItem('sb_uid');
    const caso = await supabase.from('aee_casos').select('professor_regular_id').eq('id', casoAEEAtualId).single();
    const ehRegular = caso.data?.professor_regular_id === meuId;

    const { error } = await supabase.from('aee_comentarios').insert([{
        caso_id: casoAEEAtualId,
        autor_id: meuId,
        autor_tipo: ehRegular ? 'regular' : 'aee',
        mensagem: msg
    }]);

    if (error) {
        alert('❌ Erro: ' + error.message);
        return;
    }

    document.getElementById('modalAEEMensagem').value = '';
    abrirDetalhesAEE(casoAEEAtualId); // Recarrega
}

async function aprovarAEE(tipo) {
    const campo = tipo === 'regular' ? 'aprovacao_regular' : 'aprovacao_aee';
    const { data: caso } = await supabase.from('aee_casos').select('*').eq('id', casoAEEAtualId).single();

    const update = { [campo]: true };
    if (caso.aprovacao_regular && caso.aprovacao_aee) {
        update.status_global = 'concluido';
        update.data_fechamento = new Date().toISOString();
    }

    await supabase.from('aee_casos').update(update).eq('id', casoAEEAtualId);
    abrirDetalhesAEE(casoAEEAtualId);
    carregarCasosAEE();
}

function fecharModalDetalhesAEE() {
    document.getElementById('modalDetalhesAEE').style.display = 'none';
}

// ========================================================================
// 📋 PEI - PLANO EDUCACIONAL INDIVIDUALIZADO
// ========================================================================
var casoAEEAtualParaPEI = null;

function abrirModalNovoPEI(casoIdOpcional) {
    let casoId = casoIdOpcional;
    if (!casoId) {
        // Chamado do modal de detalhes → usa o caso aberto
        casoId = casoAEEAtualId;
        origemPEI = 'modal';
    } else {
        origemPEI = 'view';
    }
    if (!casoId) { alert('⚠️ Selecione um caso AEE primeiro!'); return; }

    document.getElementById('peiId').value = '';
    document.getElementById('peiCasoId').value = casoId;
    document.getElementById('tituloModalPEI').textContent = '📋 Novo PEI';
    document.getElementById('btnSalvarPEI').textContent = '💾 SALVAR PEI';
    ['peiTitulo', 'peiDiagnostico', 'peiPotencialidades', 'peiBarreiras', 'peiObjetivosAnuais', 'peiObjetivosCurto', 'peiAdequacoes', 'peiRecursos', 'peiEstrategias', 'peiProfissional', 'peiIndicadores', 'peiResultados'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('peiInicio').value = new Date().toISOString().split('T')[0];
    document.getElementById('peiRevisao').value = '';
    document.getElementById('peiStatus').value = 'planejamento';
    document.getElementById('modalNovoPEI').style.display = 'block';
}

function fecharModalPEI() {
    document.getElementById('modalNovoPEI').style.display = 'none';
}

async function salvarPEI() {
    const id = document.getElementById('peiId').value;
    const meuId = localStorage.getItem('sb_uid');

    const dados = {
        caso_id: document.getElementById('peiCasoId').value,
        professor_id: meuId,
        titulo: document.getElementById('peiTitulo').value.trim(),
        diagnostico_nee: document.getElementById('peiDiagnostico').value.trim(),
        potencialidades: document.getElementById('peiPotencialidades').value.trim(),
        barreiras: document.getElementById('peiBarreiras').value.trim(),
        objetivos_anuais: document.getElementById('peiObjetivosAnuais').value.trim(),
        objetivos_curto_prazo: document.getElementById('peiObjetivosCurto').value.trim(),
        adequacoes_curriculares: document.getElementById('peiAdequacoes').value.trim(),
        recursos_acessibilidade: document.getElementById('peiRecursos').value.trim(),
        estrategias_sensoriais: document.getElementById('peiEstrategias').value.trim(),
        profissional_apoio: document.getElementById('peiProfissional').value.trim(),
        data_inicio: document.getElementById('peiInicio').value || null,
        data_revisao: document.getElementById('peiRevisao').value || null,
        indicadores: document.getElementById('peiIndicadores').value.trim(),
        status: document.getElementById('peiStatus').value,
        resultados: document.getElementById('peiResultados').value.trim()
    };

    if (!dados.titulo) {
        alert('⚠️ Preencha o título do PEI!');
        return;
    }

    try {
        let result;
        if (id) {
            result = await supabase.from('aee_planos').update(dados).eq('id', id);
        } else {
            result = await supabase.from('aee_planos').insert([dados]);
        }

        if (result.error) throw result.error;

        alert(id ? '✅ PEI atualizado!' : '✅ PEI criado!');
        fecharModalPEI();
        if (origemPEI === 'view') { carregarPEIsDaView(); carregarKPIsPEIs(); }
        else { carregarPEIsDoCaso(casoAEEAtualParaPEI || casoAEEAtualId); }
    } catch (e) {
        alert('❌ Erro: ' + e.message);
    }
}

async function carregarPEIsDoCaso(casoId) {
    console.log('📋 [PEI] Carregando PEIs do caso:', casoId);

    // Garante que a seção existe (injeta se não tiver)
    let container = document.getElementById('modalAEEPEILista');
    if (!container) {
        const chatDiv = document.getElementById('modalAEEChat');
        if (!chatDiv) { console.error('❌ [PEI] modalAEEChat não encontrado'); return; }

        const area = document.createElement('div');
        area.id = 'modalAEEPEIArea';
        area.style.cssText = 'background:white; padding:15px; border-radius:8px; margin-bottom:20px; border-left:4px solid #f59e0b;';
        area.innerHTML =
            '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">' +
            '<h4 style="margin:0; color:#92400e; font-size:14px;">📋 PEI - Plano Educacional Individualizado</h4>' +
            '<button onclick="abrirModalNovoPEI()" style="padding:6px 12px; background:#f59e0b; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px; font-weight:bold;">➕ Novo PEI</button>' +
            '</div>' +
            '<div id="modalAEEPEILista"><p style="color:#666; font-size:13px; margin:0;">⏳ Carregando...</p></div>';

        chatDiv.parentNode.insertBefore(area, chatDiv);
        container = document.getElementById('modalAEEPEILista');
        console.log('✅ [PEI] Seção injetada no modal!');
    }

    try {
        const { data: peis, error } = await supabase
            .from('aee_planos')
            .select('*')
            .eq('caso_id', casoId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!peis || peis.length === 0) {
            container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">📭 Nenhum PEI criado ainda. Clique em "➕ Novo PEI".</p>';
            return;
        }

        const statusInfo = {
            'planejamento': { cor: '#3b82f6', label: '📝 Planejamento' },
            'em_execucao': { cor: '#f59e0b', label: '🔄 Em Execução' },
            'revisao': { cor: '#8b5cf6', label: '🔍 Em Revisão' },
            'concluido': { cor: '#10b981', label: '✅ Concluído' }
        };

        container.innerHTML = peis.map(p => {
            const info = statusInfo[p.status] || statusInfo['planejamento'];
            return '<div style="padding:12px; background:#fffbeb; border-radius:6px; border-left:3px solid ' + info.cor + '; margin-bottom:10px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">' +
                '<strong style="font-size:13px; color:#92400e;">' + (p.titulo || 'Sem título') + '</strong>' +
                '<div style="display:flex; gap:6px; align-items:center;">' +
                '<span style="background:' + info.cor + '; color:white; padding:2px 8px; border-radius:10px; font-size:11px;">' + info.label + '</span>' +
                '<button onclick="editarPEI(\'' + p.id + '\')" style="padding:3px 8px; background:#3b82f6; color:white; border:none; border-radius:4px; cursor:pointer; font-size:11px;">✏️</button>' +
                '<button onclick="excluirPEI(\'' + p.id + '\')" style="padding:3px 8px; background:#dc3545; color:white; border:none; border-radius:4px; cursor:pointer; font-size:11px;">🗑️</button>' +
                '</div>' +
                '</div>' +
                (p.diagnostico_nee ? '<div style="font-size:12px; color:#666;"><strong>🧩 NEE:</strong> ' + p.diagnostico_nee + '</div>' : '') +
                (p.potencialidades ? '<div style="font-size:12px; color:#666; margin-top:4px;"><strong>💪 Potencialidades:</strong> ' + p.potencialidades.substring(0, 100) + (p.potencialidades.length > 100 ? '...' : '') + '</div>' : '') +
                (p.barreiras ? '<div style="font-size:12px; color:#666; margin-top:4px;"><strong>🚧 Barreiras:</strong> ' + p.barreiras.substring(0, 100) + (p.barreiras.length > 100 ? '...' : '') + '</div>' : '') +
                (p.adequacoes_curriculares ? '<div style="font-size:12px; color:#666; margin-top:4px;"><strong>📚 Adequações:</strong> ' + p.adequacoes_curriculares.substring(0, 100) + (p.adequacoes_curriculares.length > 100 ? '...' : '') + '</div>' : '') +
                (p.resultados ? '<div style="background:#d1fae5; padding:8px; border-radius:4px; margin-top:6px; font-size:12px;"><strong>🏆 Resultados:</strong> ' + p.resultados + '</div>' : '') +
                '<div style="font-size:11px; color:#999; margin-top:6px;">' +
                (p.data_inicio ? '📅 Início: ' + new Date(p.data_inicio).toLocaleDateString('pt-BR') : '') +
                (p.data_revisao ? ' | 🔄 Revisão: ' + new Date(p.data_revisao).toLocaleDateString('pt-BR') : '') +
                '</div>' +
                '</div>';
        }).join('');

        console.log('✅ [PEI] ' + peis.length + ' PEI(s) exibido(s)');
    } catch (e) {
        console.error('❌ [PEI] Erro:', e);
        container.innerHTML = '<p style="color:#dc3545; font-size:13px;">❌ ' + e.message + '</p>';
    }
}

async function editarPEI(id) {
    const { data: p, error } = await supabase.from('aee_planos').select('*').eq('id', id).single();
    if (error) { alert('❌ Erro: ' + error.message); return; }

    document.getElementById('peiId').value = p.id;
    document.getElementById('peiCasoId').value = p.caso_id;
    document.getElementById('tituloModalPEI').textContent = '✏️ Editar PEI';
    document.getElementById('btnSalvarPEI').textContent = '💾 SALVAR ALTERAÇÕES';

    document.getElementById('peiTitulo').value = p.titulo || '';
    document.getElementById('peiDiagnostico').value = p.diagnostico_nee || '';
    document.getElementById('peiPotencialidades').value = p.potencialidades || '';
    document.getElementById('peiBarreiras').value = p.barreiras || '';
    document.getElementById('peiObjetivosAnuais').value = p.objetivos_anuais || '';
    document.getElementById('peiObjetivosCurto').value = p.objetivos_curto_prazo || '';
    document.getElementById('peiAdequacoes').value = p.adequacoes_curriculares || '';
    document.getElementById('peiRecursos').value = p.recursos_acessibilidade || '';
    document.getElementById('peiEstrategias').value = p.estrategias_sensoriais || '';
    document.getElementById('peiProfissional').value = p.profissional_apoio || '';
    document.getElementById('peiInicio').value = p.data_inicio || '';
    document.getElementById('peiRevisao').value = p.data_revisao || '';
    document.getElementById('peiIndicadores').value = p.indicadores || '';
    document.getElementById('peiStatus').value = p.status || 'planejamento';
    document.getElementById('peiResultados').value = p.resultados || '';

    document.getElementById('modalNovoPEI').style.display = 'block';
}

async function excluirPEI(id) {
    if (!confirm('Excluir este PEI?')) return;
    const { error } = await supabase.from('aee_planos').delete().eq('id', id);
    if (error) { alert('❌ Erro: ' + error.message); return; }
    alert('✅ PEI excluído!');
    carregarPEIsDoCaso(casoAEEAtualParaPEI);
}

// ========================================================================
// 📋 VIEW DE GESTÃO DE PEIs
// ========================================================================
var origemPEI = 'modal'; // 'modal' ou 'view'
var peiOriginalId = null;

async function carregarCasosParaPEIs() {
    console.log('📋 [PEIS-VIEW] Carregando casos...');
    var select = document.getElementById('peisSelecionarCaso');
    if (!select) return;
    select.innerHTML = '<option value="">Carregando...</option>';
    var meuId = localStorage.getItem('sb_uid');

    try {
        const { data: casos, error } = await supabase
            .from('aee_casos')
            .select('*')
            .or(`professor_regular_id.eq.${meuId},professor_aee_id.eq.${meuId},criado_por.eq.${meuId}`)
            .neq('status_global', 'concluido')
            .order('created_at', { ascending: false });
        if (error) throw error;

        const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
        const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);

        if (!casos || casos.length === 0) {
            select.innerHTML = '<option value="">Nenhum caso AEE ativo</option>';
            return;
        }
        select.innerHTML = '<option value="">Selecione o caso...</option>' +
            casos.map(c => '<option value="' + c.id + '">' + (mapaAlunos[c.aluno_id] || 'Aluno #' + c.aluno_id) + ' | 🧩 ' + (c.tipo_nee || '-') + '</option>').join('');
    } catch (e) {
        console.error('❌ [PEIS-VIEW] Erro:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

async function carregarPEIsDaView() {
    var casoId = document.getElementById('peisSelecionarCaso').value;
    var container = document.getElementById('listaPEIsContainer');
    if (!container) return;
    if (!casoId) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">👆 Selecione um caso acima para ver os PEIs.</p>';
        return;
    }

    container.innerHTML = '<p style="text-align:center; color:#666;">⏳ Carregando PEIs...</p>';
    try {
        const { data: peis, error } = await supabase
            .from('aee_planos')
            .select('*')
            .eq('caso_id', casoId)
            .order('created_at', { ascending: false });
        if (error) throw error;

        if (!peis || peis.length === 0) {
            container.innerHTML = '<div style="text-align:center; color:#666; padding:40px; background:#f9fafb; border-radius:8px;">' +
                '📭 Nenhum PEI para este caso.<br><br>' +
                '<button onclick="abrirModalNovoPEI(\'' + casoId + '\')" style="padding:10px 20px; background:#f59e0b; color:white; border:none; border-radius:6px; cursor:pointer;">➕ Criar Primeiro PEI</button></div>';
            return;
        }

        const statusInfo = {
            'planejamento': { cor: '#3b82f6', label: '📝 Planejamento' },
            'em_execucao': { cor: '#f59e0b', label: '🔄 Em Execução' },
            'revisao': { cor: '#8b5cf6', label: '🔍 Em Revisão' },
            'concluido': { cor: '#10b981', label: '✅ Concluído' }
        };

        container.innerHTML = peis.map(p => {
            const info = statusInfo[p.status] || statusInfo['planejamento'];
            const vencido = p.data_revisao && new Date(p.data_revisao) < new Date() && p.status !== 'concluido';
            return '<div style="background:white; padding:20px; border-radius:8px; margin-bottom:15px; box-shadow:0 2px 4px rgba(0,0,0,0.1); border-left:4px solid ' + (vencido ? '#dc3545' : info.cor) + ';">' +
                '<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px;">' +
                '<div><h4 style="margin:0; color:#92400e;">' + (p.titulo || 'Sem título') + '</h4>' +
                '<span style="background:' + info.cor + '; color:white; padding:2px 8px; border-radius:10px; font-size:11px; display:inline-block; margin-top:4px;">' + info.label + '</span>' +
                (vencido ? '<span style="background:#dc3545; color:white; padding:2px 8px; border-radius:10px; font-size:11px; display:inline-block; margin-top:4px;">⚠️ REVISÃO VENCIDA</span>' : '') +
                '</div>' +
                '<div style="display:flex; gap:6px;">' +
                '<button onclick="abrirModalAplicarPEI(\'' + p.id + '\')" style="padding:6px 12px; background:#f59e0b; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">📋 Aplicar a outros</button>' +
                '<button onclick="editarPEI(\'' + p.id + '\')" style="padding:6px 12px; background:#3b82f6; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">✏️</button>' +
                '<button onclick="excluirPEI(\'' + p.id + '\')" style="padding:6px 12px; background:#dc3545; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">🗑️</button>' +
                '</div>' +
                '</div>' +
                (p.diagnostico_nee ? '<div style="font-size:13px; color:#666; margin-bottom:6px;"><strong>🧩 NEE:</strong> ' + p.diagnostico_nee + '</div>' : '') +
                (p.potencialidades ? '<div style="font-size:13px; color:#666; margin-bottom:6px; white-space:pre-wrap;"><strong>💪 Potencialidades:</strong> ' + p.potencialidades.substring(0, 150) + (p.potencialidades.length > 150 ? '...' : '') + '</div>' : '') +
                (p.barreiras ? '<div style="font-size:13px; color:#666; margin-bottom:6px; white-space:pre-wrap;"><strong>🚧 Barreiras:</strong> ' + p.barreiras.substring(0, 150) + (p.barreiras.length > 150 ? '...' : '') + '</div>' : '') +
                (p.adequacoes_curriculares ? '<div style="font-size:13px; color:#666; margin-bottom:6px; white-space:pre-wrap;"><strong>📚 Adequações:</strong> ' + p.adequacoes_curriculares.substring(0, 150) + (p.adequacoes_curriculares.length > 150 ? '...' : '') + '</div>' : '') +
                (p.resultados ? '<div style="background:#d1fae5; padding:10px; border-radius:6px; margin-top:10px; font-size:12px;"><strong>🏆 Resultados:</strong> ' + p.resultados + '</div>' : '') +
                '<div style="font-size:12px; color:#999; margin-top:10px;">' +
                (p.data_inicio ? '📅 Início: ' + new Date(p.data_inicio).toLocaleDateString('pt-BR') : '') +
                (p.data_revisao ? ' | 🔄 Revisão: ' + new Date(p.data_revisao).toLocaleDateString('pt-BR') : '') +
                '</div>' +
                '</div>';
        }).join('');
    } catch (e) {
        console.error('❌ [PEIS-VIEW] Erro:', e);
        container.innerHTML = '<p style="color:#dc3545;">❌ ' + e.message + '</p>';
    }
}

async function carregarKPIsPEIs() {
    console.log('📊 [PEIS-VIEW] Carregando KPIs...');
    const meuId = localStorage.getItem('sb_uid');
    try {
        const { data: casos } = await supabase
            .from('aee_casos')
            .select('id')
            .or(`professor_regular_id.eq.${meuId},professor_aee_id.eq.${meuId},criado_por.eq.${meuId}`);
        const idsCasos = (casos || []).map(c => c.id);

        let peis = [];
        if (idsCasos.length > 0) {
            const { data } = await supabase.from('aee_planos').select('*').in('caso_id', idsCasos);
            peis = data || [];
        }

        const total = peis.length;
        const emExecucao = peis.filter(p => p.status === 'em_execucao').length;
        const vencidos = peis.filter(p => p.data_revisao && new Date(p.data_revisao) < new Date() && p.status !== 'concluido').length;
        const concluidos = peis.filter(p => p.status === 'concluido').length;

        document.getElementById('peisKPIs').innerHTML =
            '<div style="background:white; padding:15px; border-radius:8px; text-align:center; border-top:4px solid #667eea; box-shadow:0 2px 4px rgba(0,0,0,0.08);"><div style="font-size:26px; font-weight:bold; color:#667eea;">' + total + '</div><div style="font-size:11px; color:#666;">📋 Total de PEIs</div></div>' +
            '<div style="background:white; padding:15px; border-radius:8px; text-align:center; border-top:4px solid #f59e0b; box-shadow:0 2px 4px rgba(0,0,0,0.08);"><div style="font-size:26px; font-weight:bold; color:#f59e0b;">' + emExecucao + '</div><div style="font-size:11px; color:#666;">🔄 Em Execução</div></div>' +
            '<div style="background:white; padding:15px; border-radius:8px; text-align:center; border-top:4px solid #dc3545; box-shadow:0 2px 4px rgba(0,0,0,0.08);"><div style="font-size:26px; font-weight:bold; color:#dc3545;">' + vencidos + '</div><div style="font-size:11px; color:#666;">⚠️ Vencidos</div></div>' +
            '<div style="background:white; padding:15px; border-radius:8px; text-align:center; border-top:4px solid #10b981; box-shadow:0 2px 4px rgba(0,0,0,0.08);"><div style="font-size:26px; font-weight:bold; color:#10b981;">' + concluidos + '</div><div style="font-size:11px; color:#666;">✅ Concluídos</div></div>';

        const alerta = document.getElementById('peisAlertaVencidos');
        if (vencidos > 0) {
            alerta.innerHTML = '<div style="background:#fee2e2; padding:15px; border-radius:8px; border-left:4px solid #dc3545;"><strong style="color:#991b1b;">⚠️ ' + vencidos + ' PEI(s) com revisão vencida!</strong><div style="font-size:13px; color:#991b1b; margin-top:4px;">O PEI deve ser revisado periodicamente. Verifique as datas de revisão dos planos ativos.</div></div>';
        } else {
            alerta.innerHTML = '';
        }
    } catch (e) {
        console.error('❌ [PEIS-VIEW] Erro KPIs:', e);
    }
}

// ========================================================================
// 📋 APLICAR PEI A OUTROS CASOS
// ========================================================================
async function abrirModalAplicarPEI(peiId) {
    console.log('📋 [APLICAR-PEI] Abrindo para PEI:', peiId);
    peiOriginalId = peiId;
    origemPEI = 'view';

    const { data: pei, error } = await supabase.from('aee_planos').select('*').eq('id', peiId).single();
    if (error || !pei) { alert('❌ Erro ao carregar PEI.'); return; }
    document.getElementById('aplicarPEITitulo').textContent = pei.titulo;

    const meuId = localStorage.getItem('sb_uid');
    const { data: casos } = await supabase
        .from('aee_casos')
        .select('*')
        .or(`professor_regular_id.eq.${meuId},professor_aee_id.eq.${meuId},criado_por.eq.${meuId}`)
        .neq('status_global', 'concluido');
    const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
    const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);

    const { data: jaTem } = await supabase.from('aee_planos').select('caso_id').eq('titulo', pei.titulo);
    const temSimilar = new Set((jaTem || []).map(p => p.caso_id));

    document.getElementById('listaCasosAplicarPEI').innerHTML = (casos || []).map(c => {
        const nome = mapaAlunos[c.aluno_id] || 'Aluno #' + c.aluno_id;
        const ehOrigem = c.id === pei.caso_id;
        return '<label style="display:flex; align-items:center; gap:10px; padding:10px; border-bottom:1px solid #f0f0f0; cursor:pointer;' + (ehOrigem ? 'background:#f0fdf4; opacity:0.7;' : '') + '">' +
            '<input type="checkbox" class="chk-caso-peis" value="' + c.id + '" ' + (ehOrigem ? 'disabled checked' : '') + ' style="width:18px; height:18px;">' +
            '<div style="flex:1;"><div style="font-weight:600;">' + nome + '</div><div style="font-size:12px; color:#666;">🧩 ' + (c.tipo_nee || '-') + '</div></div>' +
            (ehOrigem ? '<span style="background:#10b981; color:white; padding:2px 6px; border-radius:4px; font-size:10px;">✅ origem</span>' :
                temSimilar.has(c.id) ? '<span style="background:#f59e0b; color:white; padding:2px 6px; border-radius:4px; font-size:10px;">⚠️ já tem</span>' : '') +
            '</label>';
    }).join('') || '<p style="text-align:center; color:#666;">Nenhum caso ativo.</p>';

    document.getElementById('modalAplicarPEI').style.display = 'block';
}

async function confirmarAplicacaoPEI() {
    const selecionados = Array.from(document.querySelectorAll('.chk-caso-peis:checked:not(:disabled)')).map(c => c.value);
    if (selecionados.length === 0) { alert('⚠️ Selecione pelo menos um caso!'); return; }
    if (!confirm('Aplicar este PEI para ' + selecionados.length + ' caso(s)?')) return;

    const { data: pei } = await supabase.from('aee_planos').select('*').eq('id', peiOriginalId).single();
    const meuId = localStorage.getItem('sb_uid');
    const copias = selecionados.map(casoId => ({
        caso_id: casoId, professor_id: meuId, titulo: pei.titulo,
        diagnostico_nee: pei.diagnostico_nee, potencialidades: pei.potencialidades,
        barreiras: pei.barreiras, objetivos_anuais: pei.objetivos_anuais,
        objetivos_curto_prazo: pei.objetivos_curto_prazo, adequacoes_curriculares: pei.adequacoes_curriculares,
        recursos_acessibilidade: pei.recursos_acessibilidade, estrategias_sensoriais: pei.estrategias_sensoriais,
        profissional_apoio: pei.profissional_apoio, status: 'planejamento',
        data_inicio: new Date().toISOString().split('T')[0], data_revisao: pei.data_revisao, indicadores: pei.indicadores, resultados: ''
    }));

    const { error } = await supabase.from('aee_planos').insert(copias);
    if (error) { alert('❌ Erro: ' + error.message); return; }
    alert('✅ PEI aplicado para ' + selecionados.length + ' caso(s)!');
    fecharModalAplicarPEI();
    carregarPEIsDaView();
    carregarKPIsPEIs();
}

function fecharModalAplicarPEI() {
    document.getElementById('modalAplicarPEI').style.display = 'none';
    peiOriginalId = null;
}

// ========================================================================
// ♿ BIBLIOTECA DE RECURSOS ADAPTADOS (AEE)
// ========================================================================
var bibliotecaAEE = [];

async function abrirBibliotecaAEE() {
    console.log('♿ [BIB-AEE] Abrindo...');
    document.getElementById('modalBibliotecaAEE').style.display = 'block';
    await carregarBibliotecaAEE();
}

async function carregarBibliotecaAEE() {
    console.log('♿ [BIB-AEE] Carregando...');
    const container = document.getElementById('bibAEELista');
    if (!container) return;
    container.innerHTML = '<p style="text-align:center; color:#666;">⏳ Carregando...</p>';

    try {
        const { data, error } = await supabase.from('aee_biblioteca').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        bibliotecaAEE = data || [];
        renderizarBibliotecaAEE(bibliotecaAEE);
        console.log('✅ [BIB-AEE] ' + bibliotecaAEE.length + ' recursos');
    } catch (e) {
        console.error('❌ [BIB-AEE] Erro:', e);
        container.innerHTML = '<p style="color:#dc3545;">❌ ' + e.message + '</p>';
    }
}

function renderizarBibliotecaAEE(lista) {
    const container = document.getElementById('bibAEELista');
    if (!container) return;
    if (lista.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhum recurso. Clique em ➕ Novo Recurso.</p>';
        return;
    }
    const meuId = localStorage.getItem('sb_uid');
    const tipoIcon = {
        'jogo_sensorial': '🎲', 'comunicacao_alternativa': '💬', 'material_baixa_visao': '👁️',
        'agenda_visual': '📅', 'atividade_adaptada': '📝', 'recurso_tecnologico': '💻',
        'estrategia_comportamental': '🧘', 'outro': '📦'
    };
    const visIcon = { 'privado': '🔒', 'compartilhado': '🤝', 'publico': '🌍' };

    container.innerHTML = lista.map(a => {
        const ehMinha = a.professor_id === meuId;
        const icon = tipoIcon[a.tipo_recurso] || '📦';
        const vis = visIcon[a.visibilidade] || '🔒';
        return '<div style="background:white; padding:15px; border-radius:8px; margin-bottom:12px; box-shadow:0 2px 4px rgba(0,0,0,0.1); border-left:4px solid #f59e0b;">' +
            '<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">' +
            '<div style="flex:1;"><h4 style="margin:0; color:#92400e;">' + icon + ' ' + (a.titulo || 'Sem título') + ' ' + vis + '</h4>' +
            '<div style="font-size:12px; color:#666; margin-top:4px;">' +
            (a.tipo_nee ? '🧩 ' + a.tipo_nee + ' | ' : '') +
            '👤 ' + (ehMinha ? 'Você' : 'Outro professor') +
            (a.uso_count ? ' | 📊 Usado ' + a.uso_count + 'x' : '') +
            '</div></div>' +
            (ehMinha ? '<button onclick="excluirRecursoAEE(\'' + a.id + '\')" style="padding:4px 8px; background:#dc3545; color:white; border:none; border-radius:4px; cursor:pointer; font-size:11px;">🗑️</button>' : '') +
            '</div>' +
            (a.descricao ? '<div style="font-size:13px; color:#333; margin-bottom:8px;">' + a.descricao + '</div>' : '') +
            (a.conteudo ? '<details style="font-size:12px;"><summary style="cursor:pointer; font-weight:600; color:#f59e0b;">Ver conteúdo</summary><div style="white-space:pre-wrap; margin-top:8px; padding:8px; background:#f9fafb; border-radius:4px;">' + a.conteudo + '</div></details>' : '') +
            (a.link_arquivo ? '<div style="margin-top:8px;"><a href="' + a.link_arquivo + '" target="_blank" style="color:#3b82f6; text-decoration:none; font-weight:600;">🔗 Abrir arquivo</a></div>' : '') +
            (a.tags ? '<div style="margin-top:8px; font-size:11px; color:#999;">🏷️ ' + a.tags + '</div>' : '') +
            '<div style="display:flex; gap:8px; margin-top:10px; justify-content:flex-end;">' +
            (ehMinha ? '<button onclick="editarRecursoAEE(\'' + a.id + '\')" style="padding:6px 12px; background:#3b82f6; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">✏️ Editar</button>' : '') +
            '<button onclick="aplicarRecursoAEE(\'' + a.id + '\')" style="padding:6px 12px; background:#f59e0b; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">📋 Usar com meu aluno</button>' +
            '</div>' +
            '</div>';
    }).join('');
}

function filtrarBibliotecaAEE() {
    const busca = document.getElementById('bibAEEBusca').value.toLowerCase();
    const tipoNEE = document.getElementById('bibAEETipoNEE').value;
    const filtradas = bibliotecaAEE.filter(a => {
        const matchBusca = !busca || (a.titulo && a.titulo.toLowerCase().includes(busca)) || (a.tags && a.tags.toLowerCase().includes(busca));
        const matchNEE = !tipoNEE || a.tipo_nee === tipoNEE;
        return matchBusca && matchNEE;
    });
    renderizarBibliotecaAEE(filtradas);
}

function abrirModalNovoRecursoAEE() {
    document.getElementById('recursoAEEId').value = '';
    ['recursoAEETitulo', 'recursoAEEDescricao', 'recursoAEEConteudo', 'recursoAEELink', 'recursoAEETags'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('recursoAEETipoNEE').value = '';
    document.getElementById('recursoAEETipo').value = 'jogo_sensorial';
    document.querySelector('input[name="recursoAEEVisibilidade"][value="privado"]').checked = true;
    document.getElementById('tituloModalRecursoAEE').textContent = '➕ Novo Recurso Adaptado';
    document.getElementById('btnSalvarRecursoAEE').textContent = '💾 Publicar';
    document.getElementById('modalNovoRecursoAEE').style.display = 'block';
}

async function salvarRecursoAEE() {
    const meuId = localStorage.getItem('sb_uid');
    const id = document.getElementById('recursoAEEId').value;
    const dados = {
        professor_id: meuId,
        titulo: document.getElementById('recursoAEETitulo').value.trim(),
        descricao: document.getElementById('recursoAEEDescricao').value.trim(),
        tipo_nee: document.getElementById('recursoAEETipoNEE').value,
        tipo_recurso: document.getElementById('recursoAEETipo').value,
        conteudo: document.getElementById('recursoAEEConteudo').value.trim(),
        link_arquivo: document.getElementById('recursoAEELink').value.trim(),
        tags: document.getElementById('recursoAEETags').value.trim(),
        visibilidade: document.querySelector('input[name="recursoAEEVisibilidade"]:checked').value
    };
    if (!dados.titulo) { alert('⚠️ Preencha o título!'); return; }

    try {
        let result;
        if (id) { result = await supabase.from('aee_biblioteca').update(dados).eq('id', id); }
        else { result = await supabase.from('aee_biblioteca').insert([{ ...dados, uso_count: 0 }]); }
        if (result.error) throw result.error;
        alert(id ? '✅ Recurso atualizado!' : '✅ Recurso publicado!');
        fecharModalNovoRecursoAEE();
        await carregarBibliotecaAEE();
    } catch (e) { alert('❌ Erro: ' + e.message); }
}

async function editarRecursoAEE(id) {
    const { data, error } = await supabase.from('aee_biblioteca').select('*').eq('id', id).single();
    if (error) { alert('❌ Erro: ' + error.message); return; }
    document.getElementById('recursoAEEId').value = data.id;
    document.getElementById('recursoAEETitulo').value = data.titulo || '';
    document.getElementById('recursoAEEDescricao').value = data.descricao || '';
    document.getElementById('recursoAEETipoNEE').value = data.tipo_nee || '';
    document.getElementById('recursoAEETipo').value = data.tipo_recurso || 'outro';
    document.getElementById('recursoAEEConteudo').value = data.conteudo || '';
    document.getElementById('recursoAEELink').value = data.link_arquivo || '';
    document.getElementById('recursoAEETags').value = data.tags || '';
    const vis = data.visibilidade || 'privado';
    const radio = document.querySelector('input[name="recursoAEEVisibilidade"][value="' + vis + '"]');
    if (radio) radio.checked = true;
    document.getElementById('tituloModalRecursoAEE').textContent = '✏️ Editar Recurso';
    document.getElementById('btnSalvarRecursoAEE').textContent = '💾 Salvar Alterações';
    document.getElementById('modalNovoRecursoAEE').style.display = 'block';
}

async function aplicarRecursoAEE(id) {
    const recurso = bibliotecaAEE.find(a => a.id === id);
    if (!recurso) return;
    if (!casoAEEAtualId) { alert('⚠️ Abra um caso AEE primeiro!'); return; }
    const meuId = localStorage.getItem('sb_uid');
    const { error } = await supabase.from('aee_comentarios').insert([{
        caso_id: casoAEEAtualId, autor_id: meuId, autor_tipo: 'aee',
        mensagem: '📚 **Recurso aplicado:** ' + recurso.titulo + '\n' + (recurso.descricao || '') + '\n' + (recurso.link_arquivo ? '🔗 ' + recurso.link_arquivo : '')
    }]);
    if (error) { alert('❌ Erro: ' + error.message); return; }
    await supabase.from('aee_biblioteca').update({ uso_count: (recurso.uso_count || 0) + 1 }).eq('id', id);
    alert('✅ Recurso aplicado ao caso!');
    fecharBibliotecaAEE();
    abrirDetalhesAEE(casoAEEAtualId);
}

async function excluirRecursoAEE(id) {
    if (!confirm('Excluir este recurso?')) return;
    const { error } = await supabase.from('aee_biblioteca').delete().eq('id', id);
    if (error) { alert('❌ Erro: ' + error.message); return; }
    alert('✅ Recurso excluído!');
    await carregarBibliotecaAEE();
}

function fecharBibliotecaAEE() { document.getElementById('modalBibliotecaAEE').style.display = 'none'; }
function fecharModalNovoRecursoAEE() { document.getElementById('modalNovoRecursoAEE').style.display = 'none'; }

// ========================================================================
// 📊 RELATÓRIOS DE INCLUSÃO (PAINEL DO GESTOR AEE)
// ========================================================================
var dadosRelatorioAEE = null;
var graficoNEEInstance = null;
var graficoStatusPEIInstance = null;

async function carregarRelatorioAEE() {
    console.log('📊 [REL-AEE] Carregando painel...');
    const meuId = localStorage.getItem('sb_uid');
    if (!meuId) return;

    try {
        // 1. Casos AEE (sem JOIN!)
        const { data: casos, error: errCasos } = await supabase
            .from('aee_casos')
            .select('*')
            .or(`professor_regular_id.eq.${meuId},professor_aee_id.eq.${meuId},criado_por.eq.${meuId}`)
            .order('created_at', { ascending: false });
        if (errCasos) throw errCasos;

        // 2. Nomes de alunos e turmas
        const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
        const { data: turmas } = await supabase.from('turmas').select('id, nome');
        const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);
        const mapaTurmas = {}; (turmas || []).forEach(t => mapaTurmas[t.id] = t.nome);

        // 3. Todos os PEIs dos casos
        const idsCasos = (casos || []).map(c => c.id);
        let peis = [];
        if (idsCasos.length > 0) {
            const { data } = await supabase.from('aee_planos').select('*').in('caso_id', idsCasos);
            peis = data || [];
        }

        // 4. Montar lista enriquecida
        const lista = (casos || []).map(c => {
            const peisDoCaso = peis.filter(p => p.caso_id === c.id);
            const temVencido = peisDoCaso.some(p =>
                p.data_revisao && new Date(p.data_revisao) < new Date() && p.status !== 'concluido'
            );
            return {
                ...c,
                nomeAluno: mapaAlunos[c.aluno_id] || 'Aluno #' + c.aluno_id,
                nomeTurma: mapaTurmas[c.turma_id] || '?',
                totalPEIs: peisDoCaso.length,
                peiVencido: temVencido
            };
        });

        dadosRelatorioAEE = lista;

        // 5. Filtros
        const fNEE = document.getElementById('relAEEFiltroNEE').value;
        const fStatus = document.getElementById('relAEEFiltroStatus').value;
        const filtrados = lista.filter(c =>
            (!fNEE || c.tipo_nee === fNEE) && (!fStatus || c.status_global === fStatus)
        );

        renderizarKPIsAEE(filtrados, peis);
        renderizarGraficoNEE(filtrados);
        renderizarGraficoStatusPEI(peis);
        renderizarAlertasAEE(lista);
        renderizarListaCasosAEE(filtrados);

        console.log('✅ [REL-AEE] ' + filtrados.length + ' casos exibidos');
    } catch (e) {
        console.error('❌ [REL-AEE] Erro:', e);
    }
}

function renderizarKPIsAEE(lista, peis) {
    const total = lista.length;
    const abertos = lista.filter(c => c.status_global === 'aberto').length;
    const andamento = lista.filter(c => c.status_global === 'em_andamento').length;
    const concluidos = lista.filter(c => c.status_global === 'concluido').length;
    const vencidos = lista.filter(c => c.peiVencido).length;
    const comPEI = lista.filter(c => c.totalPEIs > 0).length;
    const taxaPEI = total > 0 ? Math.round((comPEI / total) * 100) : 0;

    const cards = [
        { label: '👥 Casos AEE', valor: total, cor: '#f59e0b' },
        { label: '🔵 Abertos', valor: abertos, cor: '#3b82f6' },
        { label: '🟡 Em andamento', valor: andamento, cor: '#f59e0b' },
        { label: '🟢 Concluídos', valor: concluidos, cor: '#10b981' },
        { label: '📋 Com PEI ativo', valor: comPEI + ' (' + taxaPEI + '%)', cor: '#8b5cf6' },
        { label: '⚠️ PEI vencido', valor: vencidos, cor: vencidos > 0 ? '#dc3545' : '#10b981' }
    ];
    document.getElementById('relAEECardsKPI').innerHTML = cards.map(c =>
        '<div style="background:white; padding:15px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid ' + c.cor + ';">' +
        '<div style="font-size:24px; font-weight:bold; color:' + c.cor + ';">' + c.valor + '</div>' +
        '<div style="font-size:11px; color:#666; margin-top:4px;">' + c.label + '</div>' +
        '</div>'
    ).join('');
}

function renderizarGraficoNEE(lista) {
    const porNEE = {};
    lista.forEach(c => {
        const nee = c.tipo_nee || 'Não informado';
        porNEE[nee] = (porNEE[nee] || 0) + 1;
    });
    const labels = Object.keys(porNEE);
    const valores = Object.values(porNEE);
    const cores = ['#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444', '#06b6d4', '#ec4899', '#667eea'];

    if (graficoNEEInstance) graficoNEEInstance.destroy();
    const canvas = document.getElementById('graficoNEE');
    if (!canvas || typeof Chart === 'undefined') return;

    graficoNEEInstance = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: valores,
                backgroundColor: cores.slice(0, labels.length),
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 10 } },
                tooltip: {
                    callbacks: {
                        label: ctx => ctx.label + ': ' + ctx.parsed + ' aluno(s)'
                    }
                }
            }
        }
    });
}

function renderizarGraficoStatusPEI(peis) {
    const porStatus = { 'planejamento': 0, 'em_execucao': 0, 'revisao': 0, 'concluido': 0 };
    peis.forEach(p => { if (porStatus[p.status] !== undefined) porStatus[p.status]++; });
    const labels = ['📝 Planejamento', '🔄 Em Execução', '🔍 Em Revisão', '✅ Concluído'];
    const valores = [porStatus.planejamento, porStatus.em_execucao, porStatus.revisao, porStatus.concluido];
    const cores = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981'];

    if (graficoStatusPEIInstance) graficoStatusPEIInstance.destroy();
    const canvas = document.getElementById('graficoStatusPEI');
    if (!canvas || typeof Chart === 'undefined') return;

    graficoStatusPEIInstance = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'PEIs',
                data: valores,
                backgroundColor: cores.map(c => c + 'CC'),
                borderColor: cores,
                borderWidth: 2,
                borderRadius: 8,
                barPercentage: 0.6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    suggestedMax: 5,
                    ticks: { stepSize: 1, font: { size: 11 } },
                    grid: { color: 'rgba(0,0,0,0.05)' }
                },
                x: {
                    ticks: { font: { size: 10 } },
                    grid: { display: false }
                }
            }
        }
    });
}

function renderizarAlertasAEE(lista) {
    const vencidos = lista.filter(c => c.peiVencido);
    const semPEI = lista.filter(c => c.totalPEIs === 0 && c.status_global !== 'concluido');
    const container = document.getElementById('relAEEAlertas');
    let html = '';

    if (vencidos.length > 0) {
        html += '<div style="background:#fee2e2; padding:15px; border-radius:8px; border-left:4px solid #dc3545; margin-bottom:12px;">' +
            '<strong style="color:#991b1b;">⚠️ ' + vencidos.length + ' caso(s) com PEI de revisão vencida:</strong>' +
            '<div style="margin-top:8px; font-size:13px; color:#991b1b;">' +
            vencidos.map(c => '• ' + c.nomeAluno + ' (' + c.nomeTurma + ' | 🧩 ' + c.tipo_nee + ')').join('<br>') +
            '</div></div>';
    }
    if (semPEI.length > 0) {
        html += '<div style="background:#fef3c7; padding:15px; border-radius:8px; border-left:4px solid #f59e0b;">' +
            '<strong style="color:#92400e;">📋 ' + semPEI.length + ' caso(s) SEM PEI criado:</strong>' +
            '<div style="margin-top:8px; font-size:13px; color:#92400e;">' +
            semPEI.map(c => '• ' + c.nomeAluno + ' (' + c.nomeTurma + ' | 🧩 ' + c.tipo_nee + ')').join('<br>') +
            '</div></div>';
    }
    container.innerHTML = html;
}

function renderizarListaCasosAEE(lista) {
    const container = document.getElementById('relAEEListaCasos');
    if (lista.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:20px;">📭 Nenhum caso nesta categoria.</p>';
        return;
    }
    const statusLabel = { 'aberto': '🔵 Aberto', 'em_andamento': '🟡 Em andamento', 'concluido': '🟢 Concluído' };
    container.innerHTML = '<table style="width:100%; border-collapse:collapse;">' +
        '<thead><tr style="background:#f3f4f6; text-align:left;">' +
        '<th style="padding:10px;">#</th><th style="padding:10px;">Aluno</th><th style="padding:10px;">Turma</th>' +
        '<th style="padding:10px;">NEE</th><th style="padding:10px;">Status</th><th style="padding:10px;">PEIs</th>' +
        '<th style="padding:10px;">Revisão</th></tr></thead><tbody>' +
        lista.map((c, i) => {
            const corStatus = c.status_global === 'concluido' ? '#10b981' : (c.status_global === 'em_andamento' ? '#f59e0b' : '#3b82f6');
            return '<tr style="border-bottom:1px solid #eee;">' +
                '<td style="padding:10px;">' + (i + 1) + '</td>' +
                '<td style="padding:10px; font-weight:600;">' + c.nomeAluno + '</td>' +
                '<td style="padding:10px; color:#666;">' + c.nomeTurma + '</td>' +
                '<td style="padding:10px;">🧩 ' + (c.tipo_nee || '-') + '</td>' +
                '<td style="padding:10px;"><span style="color:' + corStatus + '; font-weight:600;">' + (statusLabel[c.status_global] || c.status_global) + '</span></td>' +
                '<td style="padding:10px; text-align:center;">' + (c.totalPEIs || 0) + '</td>' +
                '<td style="padding:10px;">' + (c.peiVencido ? '<span style="background:#fee2e2; color:#991b1b; padding:2px 8px; border-radius:10px; font-size:11px;">⚠️ Vencido</span>' : '<span style="color:#10b981;">✓ OK</span>') + '</td>' +
                '</tr>';
        }).join('') + '</tbody></table>';
}

// ========================================================================
// 📄 EXPORTAR PDF DE INCLUSÃO
// ========================================================================
function exportarRelatorioAEEPDF() {
    if (!dadosRelatorioAEE || dadosRelatorioAEE.length === 0) {
        alert('⚠️ Nenhum dado para exportar.');
        return;
    }
    const fNEE = document.getElementById('relAEEFiltroNEE').value;
    const fStatus = document.getElementById('relAEEFiltroStatus').value;
    const lista = dadosRelatorioAEE.filter(c =>
        (!fNEE || c.tipo_nee === fNEE) && (!fStatus || c.status_global === fStatus)
    );

    const statusLabel = { 'aberto': 'Aberto', 'em_andamento': 'Em andamento', 'concluido': 'Concluído' };
    const linhas = lista.map((c, i) =>
        '<tr><td>' + (i + 1) + '</td><td>' + c.nomeAluno + '</td><td>' + c.nomeTurma + '</td><td>' + (c.tipo_nee || '-') + '</td><td>' + (statusLabel[c.status_global] || c.status_global) + '</td><td>' + (c.totalPEIs || 0) + '</td><td>' + (c.peiVencido ? '⚠️ VENCIDA' : 'OK') + '</td></tr>'
    ).join('');

    const total = lista.length;
    const concluidos = lista.filter(c => c.status_global === 'concluido').length;
    const vencidos = lista.filter(c => c.peiVencido).length;
    const semPEI = lista.filter(c => c.totalPEIs === 0).length;

    const html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatório de Inclusão</title>' +
        '<style>body{font-family:Arial,sans-serif;padding:30px;color:#333;}' +
        'h1{color:#92400e;border-bottom:3px solid #f59e0b;padding-bottom:10px;}' +
        'table{width:100%;border-collapse:collapse;margin-top:20px;}' +
        'th{background:#92400e;color:white;padding:10px;text-align:left;font-size:13px;}' +
        'td{padding:8px;border-bottom:1px solid #ddd;font-size:12px;}' +
        'tr:nth-child(even){background:#f9f9f9;}' +
        '.resumo{background:#fffbeb;padding:15px;border-radius:8px;margin-top:15px;font-size:13px;border-left:4px solid #f59e0b;}' +
        '.alerta{background:#fee2e2;color:#991b1b;padding:10px;border-radius:6px;margin-top:10px;font-size:12px;}' +
        '.rodape{margin-top:30px;font-size:11px;color:#999;text-align:center;border-top:1px solid #eee;padding-top:10px;}' +
        '.assinatura{margin-top:40px;display:flex;justify-content:space-between;}' +
        '.assinatura div{border-top:1px solid #333;padding-top:8px;width:45%;text-align:center;font-size:12px;}</style></head><body>' +
        '<h1>📊 Relatório de Inclusão - AEE</h1>' +
        '<div class="resumo"><strong>Gerado em:</strong> ' + new Date().toLocaleString('pt-BR') + '<br>' +
        '<strong>Total de casos:</strong> ' + total + ' | <strong>Concluídos:</strong> ' + concluidos + ' | ' +
        '<strong>PEIs vencidos:</strong> ' + vencidos + ' | <strong>Sem PEI:</strong> ' + semPEI + '</div>' +
        (vencidos > 0 ? '<div class="alerta">⚠️ ATENÇÃO: ' + vencidos + ' caso(s) com PEI de revisão vencida. Providenciar revisão junto à coordenação.</div>' : '') +
        '<table><thead><tr><th>#</th><th>Aluno</th><th>Turma</th><th>NEE</th><th>Status</th><th>PEIs</th><th>Revisão</th></tr></thead><tbody>' + linhas + '</tbody></table>' +
        '<div class="assinatura"><div>Professor(a) do AEE</div><div>Coordenação Pedagógica</div></div>' +
        '<div class="rodape">OMR 2.0 — Sistema de Gestão Pedagógica • Relatório de Inclusão (AEE)</div>' +
        '<script>window.onload=function(){window.print();};</script></body></html>';

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
}
// ========================================================================
// 🤖 IA - GERAR ATIVIDADE ADAPTADA (AEE)
// ========================================================================
var atividadeGeradaAEE = null;

async function carregarAlunosIA() {
    console.log('🤖 [IA-AEE] Carregando alunos...');
    const select = document.getElementById('iaAlunoAEE');
    if (!select) return;
    select.innerHTML = '<option value="">Carregando...</option>';

    try {
        const meuId = localStorage.getItem('sb_uid');
        const { data: casos } = await supabase
            .from('aee_casos')
            .select('*')
            .or(`professor_regular_id.eq.${meuId},professor_aee_id.eq.${meuId},criado_por.eq.${meuId}`)
            .neq('status_global', 'concluido');

        const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
        const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);

        if (!casos || casos.length === 0) {
            select.innerHTML = '<option value="">Nenhum caso AEE ativo</option>';
            return;
        }

        select.innerHTML = '<option value="">Selecione o aluno...</option>' +
            casos.map(c => `<option value="${c.id}" data-nee="${c.tipo_nee || ''}">${mapaAlunos[c.aluno_id] || 'Aluno'} | 🧩 ${c.tipo_nee || '-'}</option>`).join('');

        select.onchange = function() {
            const opt = this.options[this.selectedIndex];
            document.getElementById('iaTipoNEE').value = opt?.dataset?.nee || '';
        };
    } catch (e) {
        console.error('❌ [IA-AEE] Erro:', e);
    }
}

async function gerarAtividadeAdaptada() {
    const casoId = document.getElementById('iaAlunoAEE').value;
    const habilidade = document.getElementById('iaHabilidade').value.trim();
    const ano = document.getElementById('iaAnoAEE').value;
    const tipoAdapt = document.getElementById('iaTipoAdaptacao').value;
    const instrucoes = document.getElementById('iaInstrucoes').value.trim();
    const tipoNEE = document.getElementById('iaTipoNEE').value;

    if (!casoId || !habilidade) {
        alert('⚠️ Selecione o aluno e preencha a habilidade/conteúdo!');
        return;
    }

    // Mostra loading
    document.getElementById('iaLoadingAEE').style.display = 'block';
    document.getElementById('iaResultadoAEE').style.display = 'none';

    // Monta o prompt específico para NEE
    const adaptacoes = {
        'TEA': 'Use linguagem clara e direta. Estruture com tópicos visuais. Evite metáforas complexas. Inclua rotina previsível. Use reforço positivo.',
        'TDAH': 'Divida em blocos curtos (máx 5 questões). Inclua pausas sugeridas. Use linguagem motivadora. Varie tipos de atividade.',
        'Deficiência Visual': 'Use fonte grande (14pt+). Descreva imagens detalhadamente. Use alto contraste. Evite dependência visual excessiva.',
        'Deficiência Auditiva': 'Priorize instruções escritas. Use apoio visual (diagramas, imagens). Evite dependência de áudio.',
        'Deficiência Intelectual': 'Use linguagem simples e concreta. Inclua exemplos do cotidiano. Reduza complexidade. Use apoio visual.',
        'AH/SD': 'Inclua desafios extras. Proponha aprofundamento. Estimule criatividade. Ofereça problemas abertos.',
        'Múltiplas': 'Combine adaptações visuais, simplificação linguística e apoio concreto.'
    };

    const adaptacaoNEE = adaptacoes[tipoNEE] || 'Adapte conforme as necessidades do aluno.';
    const adaptacaoTipo = {
        'automatica': `Aplique: ${adaptacaoNEE}`,
        'fonte_grande': 'Use fonte grande (14pt+), alto contraste, espaçamento amplo.',
        'linguagem_simples': 'Use linguagem simples, frases curtas, vocabulário acessível.',
        'menos_questoes': 'Reduza para 50% das questões, mantendo os objetivos principais.',
        'apoio_visual': 'Inclua descrições de imagens/diagramas de apoio.',
        'tempo_extra': 'Sugira tempo extra (50%) e pausas regulares.',
        'atividade_ludica': 'Transforme em atividade lúdica/concreta (jogo, manipulação).'
    }[tipoAdapt];

    const prompt = `Você é um especialista em educação especial. Crie uma atividade adaptada para aluno com ${tipoNEE || 'NEE'}, ano ${ano || 'não informado'}.

Habilidade BNCC/Conteúdo: ${habilidade}
Tipo de adaptação: ${adaptacaoTipo}
Instruções adicionais: ${instrucoes || 'Nenhuma'}

Estruture a atividade com:
1. Título claro
2. Objetivo de aprendizagem
3. Instruções passo a passo
4. Questões/atividades (adaptadas)
5. Critérios de avaliação simplificados
6. Sugestões de recursos de apoio

Formato: texto claro, pronto para imprimir.`;

    try {
        // Chama a IA (usa a mesma função do apoio, mas com prompt adaptado)
        const resposta = await chamarIA(prompt);
        
        atividadeGeradaAEE = {
            titulo: `Atividade Adaptada - ${habilidade} (${tipoNEE || 'NEE'})`,
            conteudo: resposta,
            tipoNEE,
            ano,
            tipoAdaptacao: tipoAdapt,
            habilidade
        };

        document.getElementById('iaConteudoAEE').textContent = resposta;
        document.getElementById('iaLoadingAEE').style.display = 'none';
        document.getElementById('iaResultadoAEE').style.display = 'block';
        
        console.log('✅ [IA-AEE] Atividade gerada!');
    } catch (e) {
        console.error('❌ [IA-AEE] Erro:', e);
        document.getElementById('iaLoadingAEE').style.display = 'none';
        alert('❌ Erro ao gerar: ' + e.message);
    }
}

async function chamarIA(prompt) {
    console.log('🤖 [IA-AEE] Chamando IA...');
    
    // Tenta usar a função de IA do apoio (se existir)
    if (typeof window.gerarReforcoIA === 'function') {
        console.log('🤖 [IA-AEE] Usando gerarReforcoIA do apoio');
        return await window.gerarReforcoIA(prompt);
    }
    
    // Fallback: chama Groq diretamente
    const groqKey = localStorage.getItem('groq_key') || '';
    if (!groqKey) {
        throw new Error('Chave Groq não configurada. Configure no painel do professor.');
    }
    
    console.log('🤖 [IA-AEE] Chamando Groq direto...');
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + groqKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'llama-3.1-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 2000
        })
    });
    
    if (!response.ok) {
        throw new Error('Erro na API: ' + response.status);
    }
    
    const data = await response.json();
    return data.choices[0].message.content;
}

function regenerarIA() {
    gerarAtividadeAdaptada();
}

async function salvarNaBibliotecaAEE() {
    if (!atividadeGeradaAEE) {
        alert('⚠️ Nenhuma atividade para salvar!');
        return;
    }

    const titulo = prompt('Título da atividade:', atividadeGeradaAEE.titulo);
    if (!titulo) return;

    const meuId = localStorage.getItem('sb_uid');
    const dados = {
        professor_id: meuId,
        titulo: titulo,
        descricao: `Atividade adaptada para ${atividadeGeradaAEE.tipoNEE || 'NEE'} - ${atividadeGeradaAEE.habilidade}`,
        tipo_nee: atividadeGeradaAEE.tipoNEE,
        ano_escolar: atividadeGeradaAEE.ano,
        tipo_recurso: 'atividade_adaptada',
        conteudo: atividadeGeradaAEE.conteudo,
        tags: `${atividadeGeradaAEE.tipoNEE}, ${atividadeGeradaAEE.habilidade}, ${atividadeGeradaAEE.tipoAdaptacao}`,
        visibilidade: 'privado',
        uso_count: 0
    };

    try {
        const { error } = await supabase.from('aee_biblioteca').insert([dados]);
        if (error) throw error;
        
        alert('✅ Atividade salva na Biblioteca!');
        limparFormIA();
    } catch (e) {
        alert('❌ Erro: ' + e.message);
    }
}

function limparFormIA() {
    document.getElementById('iaAlunoAEE').value = '';
    document.getElementById('iaTipoNEE').value = '';
    document.getElementById('iaHabilidade').value = '';
    document.getElementById('iaAnoAEE').value = '';
    document.getElementById('iaTipoAdaptacao').value = 'automatica';
    document.getElementById('iaInstrucoes').value = '';
    document.getElementById('iaLoadingAEE').style.display = 'none';
    document.getElementById('iaResultadoAEE').style.display = 'none';
    atividadeGeradaAEE = null;
}

// Exportar
window.carregarCasosAEE = carregarCasosAEE;
window.filtrarAEE = filtrarAEE;
window.abrirModalNovoCasoAEE = abrirModalNovoCasoAEE;
window.carregarAlunosAEE = carregarAlunosAEE;
window.salvarCasoAEE = salvarCasoAEE;
window.fecharModalNovoCasoAEE = fecharModalNovoCasoAEE;
window.abrirDetalhesAEE = abrirDetalhesAEE;
window.enviarMensagemAEE = enviarMensagemAEE;
window.aprovarAEE = aprovarAEE;
window.fecharModalDetalhesAEE = fecharModalDetalhesAEE;
window.abrirModalNovoPEI = abrirModalNovoPEI;
window.fecharModalPEI = fecharModalPEI;
window.salvarPEI = salvarPEI;
window.carregarPEIsDoCaso = carregarPEIsDoCaso;
window.editarPEI = editarPEI;
window.excluirPEI = excluirPEI;
window.carregarCasosParaPEIs = carregarCasosParaPEIs;
window.carregarPEIsDaView = carregarPEIsDaView;
window.carregarKPIsPEIs = carregarKPIsPEIs;
window.abrirModalAplicarPEI = abrirModalAplicarPEI;
window.confirmarAplicacaoPEI = confirmarAplicacaoPEI;
window.fecharModalAplicarPEI = fecharModalAplicarPEI;
window.abrirBibliotecaAEE = abrirBibliotecaAEE;
window.carregarBibliotecaAEE = carregarBibliotecaAEE;
window.filtrarBibliotecaAEE = filtrarBibliotecaAEE;
window.abrirModalNovoRecursoAEE = abrirModalNovoRecursoAEE;
window.salvarRecursoAEE = salvarRecursoAEE;
window.editarRecursoAEE = editarRecursoAEE;
window.aplicarRecursoAEE = aplicarRecursoAEE;
window.excluirRecursoAEE = excluirRecursoAEE;
window.fecharBibliotecaAEE = fecharBibliotecaAEE;
window.fecharModalNovoRecursoAEE = fecharModalNovoRecursoAEE;
window.carregarRelatorioAEE = carregarRelatorioAEE;
window.exportarRelatorioAEEPDF = exportarRelatorioAEEPDF;