// ========================================================================
// 📚 MÓDULO APOIO PEDAGÓGICO - OMR Sistema 2.0 (VERSÃO COMPLETA)
// ========================================================================
console.log('📚 [APOIO] Módulo de Apoio Pedagógico carregado!');

var apoioAlunos = [];
var apoioTurmas = [];

// ========================================================================
// 📋 Carregar lista de alunos em apoio
// ========================================================================
async function carregarListaApoio() {
    console.log('📚 [APOIO] Carregando lista de alunos...');
    var container = document.getElementById('listaApoioContainer');
    if (!container) return;
    
    container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">⏳ Carregando...</p>';
    
    try {
        var r = await supabase.from('perfis_nee').select('*').order('created_at', { ascending: false });
        if (r.error) throw r.error;
        
        var perfis = r.data || [];
        
        if (perfis.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">📭 Nenhum aluno em acompanhamento. Clique em "➕ Novo Aluno em Apoio" para começar!</p>';
            return;
        }
        
        // Busca alunos para fazer JOIN manual
        var rAlunos = await supabase.from('alunos').select('id, nome_completo, numero_chamada');
        var mapaAlunos = {};
        (rAlunos.data || []).forEach(a => mapaAlunos[a.id] = a);
        
        container.innerHTML = perfis.map(function(perfil) {
            var alunoId = perfil.aluno_id || perfil.id_aluno;
            var aluno = alunoId ? mapaAlunos[alunoId] : null;
            var nome = aluno ? aluno.nome_completo : (perfil.nome || 'Aluno #' + (perfil.id || '?'));
            var chamada = aluno && aluno.numero_chamada ? aluno.numero_chamada + '. ' : '';
            
            return '<div class="prova-item" style="display:flex; justify-content:space-between; align-items:center; padding:15px; border-bottom:1px solid #eee;">' +
                '<div>' +
                    '<strong style="font-size:16px;">' + escaparHTML(chamada + nome) + '</strong>' +
                    '<div style="color:#666; font-size:13px; margin-top:4px;">Tipo: ' + (perfil.tipo_nee || 'Não informado') + ' | Nível: ' + (perfil.nivel_suporte || '-') + ' | Tempo extra: ' + (perfil.tempo_adicional || 0) + 'min</div>' +
                '</div>' +
                '<div style="display:flex;gap:6px;">' +
                    '<button class="btn btn-primary btn-sm" onclick="editarAlunoApoio(' + perfil.id + ')">✏️ Editar</button>' +
                    '<button class="btn btn-danger btn-sm" onclick="excluirAlunoApoio(' + perfil.id + ')">🗑️ Excluir</button>' +
                '</div>' +
            '</div>';
        }).join('');
        
        console.log('✅ [APOIO] ' + perfis.length + ' alunos carregados');
    } catch (e) {
        console.error('❌ [APOIO] Erro:', e);
        container.innerHTML = '<p style="text-align: center; color: #dc3545;">❌ ' + e.message + '</p>';
    }
}

// ========================================================================
// ➕ Abrir modal de NOVO aluno
// ========================================================================
async function abrirModalNovoApoio() {
    console.log('➕ [APOIO] Abrindo modal novo aluno...');
    
    // Limpa o formulário
    document.getElementById('apoioAlunoId').value = '';
    document.getElementById('modalApoioTitulo').textContent = '➕ Novo Aluno em Apoio';
    document.getElementById('apoioAlunoTipo').value = '';
    document.getElementById('apoioAlunoNivel').value = '3';
    document.getElementById('apoioAlunoTempo').value = '0';
    document.getElementById('apoioAlunoAE').value = '';
    document.getElementById('apoioAlunoObs').value = '';
    
    // Carrega turmas
    await carregarTurmasSelectApoio();
    
    // Mostra o modal
    document.getElementById('modalApoioAluno').style.display = 'block';
}

// ========================================================================
// ✏️ Abrir modal de EDITAR aluno
// ========================================================================
async function editarAlunoApoio(id) {
    console.log('✏️ [APOIO] Editando aluno:', id);
    
    // Busca o perfil
    var r = await supabase.from('perfis_nee').select('*').eq('id', id).single();
    if (r.error) {
        alert('❌ Erro ao buscar aluno: ' + r.error.message);
        return;
    }
    
    var perfil = r.data;
    
    // Preenche o formulário
    document.getElementById('apoioAlunoId').value = perfil.id;
    document.getElementById('modalApoioTitulo').textContent = '✏️ Editar Aluno em Apoio';
    document.getElementById('apoioAlunoTipo').value = perfil.tipo_nee || '';
    document.getElementById('apoioAlunoNivel').value = perfil.nivel_suporte || '3';
    document.getElementById('apoioAlunoTempo').value = perfil.tempo_adicional || 0;
    document.getElementById('apoioAlunoAE').value = perfil.ae_defasada || '';
    document.getElementById('apoioAlunoObs').value = perfil.observacoes || '';
    
    // Carrega turmas e seleciona a correta
    await carregarTurmasSelectApoio();
    
    // Se tem aluno_id, seleciona a turma e o aluno
    var alunoId = perfil.aluno_id || perfil.id_aluno;
    if (alunoId) {
        // Busca a turma do aluno
        var rAluno = await supabase.from('alunos').select('id_turma').eq('id', alunoId).single();
        if (rAluno.data) {
            document.getElementById('apoioAlunoTurma').value = rAluno.data.id_turma;
            await carregarAlunosSelectApoio();
            document.getElementById('apoioAlunoSelect').value = alunoId;
        }
    }
    
    // Mostra o modal
    document.getElementById('modalApoioAluno').style.display = 'block';
}

// ========================================================================
// 💾 Salvar aluno (novo ou edição)
// ========================================================================
async function salvarAlunoApoio() {
    var id = document.getElementById('apoioAlunoId').value;
    var alunoId = document.getElementById('apoioAlunoSelect').value;
    var tipo = document.getElementById('apoioAlunoTipo').value;
    var nivel = document.getElementById('apoioAlunoNivel').value;
    var tempo = document.getElementById('apoioAlunoTempo').value;
    var ae = document.getElementById('apoioAlunoAE').value;
    var obs = document.getElementById('apoioAlunoObs').value;
    
    if (!alunoId) {
        alert('⚠️ Selecione um aluno!');
        return;
    }
    if (!tipo) {
        alert('⚠️ Selecione o tipo de NEE!');
        return;
    }
    
    var dados = {
        aluno_id: parseInt(alunoId),
        tipo_nee: tipo,
        nivel_suporte: parseInt(nivel),
        tempo_adicional: parseInt(tempo),
        ae_defasada: ae,
        observacoes: obs
    };
    
    try {
        var r;
        if (id) {
            // EDITAR existente
            r = await supabase.from('perfis_nee').update(dados).eq('id', id);
        } else {
            // NOVO
            r = await supabase.from('perfis_nee').insert([dados]);
        }
        
        if (r.error) throw r.error;
        
        alert('✅ Aluno salvo com sucesso!');
        fecharModalApoio();
        carregarListaApoio(); // Recarrega a lista
    } catch (e) {
        console.error('❌ [APOIO] Erro ao salvar:', e);
        alert('❌ Erro ao salvar: ' + e.message);
    }
}

// ========================================================================
// 🗑️ Excluir aluno
// ========================================================================
async function excluirAlunoApoio(id) {
    if (!confirm('Tem certeza que deseja excluir este aluno do apoio?')) return;
    
    try {
        var r = await supabase.from('perfis_nee').delete().eq('id', id);
        if (r.error) throw r.error;
        
        alert('✅ Aluno excluído!');
        carregarListaApoio();
    } catch (e) {
        console.error('❌ [APOIO] Erro ao excluir:', e);
        alert('❌ Erro ao excluir: ' + e.message);
    }
}

// ========================================================================
// 🚪 Fechar modal
// ========================================================================
function fecharModalApoio() {
    document.getElementById('modalApoioAluno').style.display = 'none';
}

// ========================================================================
// 🏫 Carregar turmas no select do modal
// ========================================================================
async function carregarTurmasSelectApoio() {
    var select = document.getElementById('apoioAlunoTurma');
    select.innerHTML = '<option value="">Carregando turmas...</option>';
    
    try {
        var r = await supabase.from('turmas').select('id, nome').order('nome');
        if (r.error) throw r.error;
        
        apoioTurmas = r.data || [];
        select.innerHTML = '<option value="">Selecione a turma...</option>' + 
            apoioTurmas.map(t => '<option value="' + t.id + '">' + t.nome + '</option>').join('');
    } catch (e) {
        console.error('❌ [APOIO] Erro ao carregar turmas:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 👤 Carregar alunos quando a turma é selecionada
// ========================================================================
async function carregarAlunosSelectApoio() {
    var turmaId = document.getElementById('apoioAlunoTurma').value;
    var select = document.getElementById('apoioAlunoSelect');
    
    if (!turmaId) {
        select.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
        return;
    }
    
    select.innerHTML = '<option value="">Carregando...</option>';
    
    try {
        var r = await supabase.from('alunos').select('id, nome_completo, numero_chamada')
            .eq('id_turma', turmaId)
            .order('numero_chamada');
        
        if (r.error) throw r.error;
        
        var alunos = r.data || [];
        select.innerHTML = '<option value="">Selecione o aluno...</option>' +
            alunos.map(a => '<option value="' + a.id + '">' + (a.numero_chamada || '') + '. ' + (a.nome_completo || 'Sem nome') + '</option>').join('');
    } catch (e) {
        console.error('❌ [APOIO] Erro ao carregar alunos:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 🏫 Carregar turmas para a view "Gerar Reforço"
// ========================================================================
async function carregarTurmasApoio() {
    console.log('📚 [APOIO] Carregando turmas para gerar reforço...');
    var select = document.getElementById('apoioTurma');
    if (!select) return;
    
    select.innerHTML = '<option value="">Carregando turmas...</option>';
    
    try {
        var r = await supabase.from('turmas').select('id, nome').order('nome');
        if (r.error) throw r.error;
        
        apoioTurmas = r.data || [];
        select.innerHTML = '<option value="">Selecione a turma...</option>' + 
            apoioTurmas.map(t => '<option value="' + t.id + '">' + t.nome + '</option>').join('');
    } catch (e) {
        console.error('❌ [APOIO] Erro:', e);
        select.innerHTML = '<option value="">Erro</option>';
    }
}

// ========================================================================
// 👤 Carregar alunos para a view "Gerar Reforço"
// ========================================================================
async function carregarAlunosApoioSelect() {
    var turmaId = document.getElementById('apoioTurma').value;
    var select = document.getElementById('apoioAluno');
    if (!select) return;
    
    if (!turmaId) {
        select.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
        return;
    }
    
    select.innerHTML = '<option value="">Carregando...</option>';
    
    try {
        var r = await supabase.from('alunos').select('id, nome_completo, numero_chamada')
            .eq('id_turma', turmaId)
            .order('numero_chamada');
        
        if (r.error) throw r.error;
        
        var alunos = r.data || [];
        select.innerHTML = '<option value="">Selecione o aluno...</option>' +
            alunos.map(a => '<option value="' + a.id + '">' + (a.numero_chamada || '') + '. ' + (a.nome_completo || 'Sem nome') + '</option>').join('');
    } catch (e) {
        console.error('❌ [APOIO] Erro:', e);
        select.innerHTML = '<option value="">Erro</option>';
    }
}

// ========================================================================
// 🤖 Gerar reforço com IA
// ========================================================================
async function gerarReforcoIA() {
    var alunoId = document.getElementById('apoioAluno').value;
    var ae = document.getElementById('apoioAE').value.trim();
    var contexto = document.getElementById('apoioContexto').value.trim();
    var resultado = document.getElementById('apoioResultadoIA');
    
    if (!alunoId) { alert('⚠️ Selecione um aluno!'); return; }
    if (!ae) { alert('⚠️ Informe a AE defasada!'); return; }
    
    resultado.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">🤖 Gerando atividade de reforço...</p>';
    
    try {
        var r = await fetch(API_BASE_URL + '/api/gerar_reforco', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_aluno: parseInt(alunoId), ae_defasada: ae, contexto: contexto })
        });
        
        var j = await r.json();
        
        if (j.sucesso && j.atividade) {
            resultado.innerHTML = '<div style="background: #f0f4ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea;">' +
                '<h4 style="color: #4A148C; margin-top: 0;">📝 Atividade de Reforço Gerada</h4>' +
                '<div style="white-space: pre-wrap; line-height: 1.8;">' + j.atividade + '</div>' +
                '<p style="text-align: right; font-size: 11px; color: #999; margin-top: 12px;">Gerado por IA</p>' +
                '</div>';
        } else {
            throw new Error(j.erro || 'Falha ao gerar');
        }
    } catch (e) {
        console.error('❌ [APOIO] Erro:', e);
        resultado.innerHTML = '<div style="padding: 20px; background: #ffe6e6; border-radius: 8px; color: #dc3545; text-align: center;">❌ ' + e.message + '</div>';
    }
}

// ========================================================================
// 🛡️ Utilitário: escapar HTML
// ========================================================================
function escaparHTML(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

console.log('✅ [APOIO] Todas as funções carregadas!');

// ========================================================================
// 🤝 VIEW 3: COLABORAÇÃO (LÓGICA COMPLETA)
// ========================================================================

var filtroColaboracaoAtual = 'pendentes';
var casoAtualId = null;

// 1. Carregar a lista de casos
async function carregarColaboracaoApoio() {
    console.log('🤝 [COLAB] Iniciando carregamento...');
    const container = document.getElementById('listaColaboracaoContainer');
    if (!container) {
        console.error('❌ [COLAB] Container não encontrado!');
        return;
    }
    container.innerHTML = '<p style="text-align:center; color:#666;">⏳ Carregando...</p>';

    const meuId = localStorage.getItem('professor_id') || sessionStorage.getItem('professor_id');
    console.log('👤 [COLAB] Meu ID:', meuId);
    
    if (!meuId) {
        container.innerHTML = '<p style="text-align:center; color:#dc3545;">❌ Professor não identificado. Faça login novamente.</p>';
        return;
    }

    try {
        // Tenta com JOIN primeiro
        console.log('🔍 [COLAB] Buscando casos no Supabase...');
        let { data: casos, error } = await supabase
            .from('apoio_pedagogico')
            .select('*, alunos(nome_completo, numero_chamada), turmas(nome)')
            .or(`professor_regular_id.eq.${meuId},professor_apoio_id.eq.${meuId}`)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('❌ [COLAB] Erro na query:', error);
            container.innerHTML = `<p style="text-align:center; color:#dc3545;">❌ Erro: ${error.message}</p>`;
            return;
        }

        console.log('📦 [COLAB] Casos recebidos:', casos?.length || 0);

        if (!casos || casos.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhum caso nesta categoria.</p>';
            return;
        }

        // Filtragem
        let casosFiltrados = casos.filter(c => {
            const ehRegular = c.professor_regular_id === meuId;
            const ehApoio = c.professor_apoio_id === meuId;
            const concluido = c.status_global === 'concluido';
            const aprovacaoMinha = ehRegular ? c.aprovacao_regular : c.aprovacao_apoio;
            const aprovacaoOutro = ehRegular ? c.aprovacao_apoio : c.aprovacao_regular;

            if (filtroColaboracaoAtual === 'concluidos') return concluido;
            if (filtroColaboracaoAtual === 'pendentes') return !concluido && !aprovacaoMinha && aprovacaoOutro;
            if (filtroColaboracaoAtual === 'meus') return !concluido && (ehRegular || ehApoio);
            return true;
        });

        console.log('🔍 [COLAB] Casos filtrados:', casosFiltrados.length);

        if (casosFiltrados.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhum caso nesta categoria.</p>';
            return;
        }

        container.innerHTML = casosFiltrados.map(c => {
            const nomeAluno = c.alunos?.nome_completo || 'Aluno não identificado';
            const turma = c.turmas?.nome || '?';
            const statusCor = c.status_global === 'concluido' ? '#10b981' : (c.status_global === 'em_andamento' ? '#f59e0b' : '#3b82f6');
            
            return `<div class="prova-item" style="display:flex; justify-content:space-between; align-items:center; padding:15px; border-bottom:1px solid #eee; cursor:pointer; transition:background 0.2s;" onmouseover="this.style.background='#f3f4f6'" onmouseout="this.style.background='white'" onclick="abrirModalColaboracao('${c.id}')">
                <div>
                    <strong style="font-size:16px;">${nomeAluno}</strong>
                    <div style="color:#666; font-size:13px; margin-top:4px;">🏫 ${turma} | 🎯 ${c.ae_defasada || 'AE não informada'}</div>
                </div>
                <div style="text-align:right;">
                    <span style="background:${statusCor}; color:white; padding:4px 8px; border-radius:12px; font-size:11px; text-transform:uppercase;">${c.status_global.replace('_', ' ')}</span>
                    <div style="font-size:11px; color:#999; margin-top:4px;">Clique para abrir o chat ➔</div>
                </div>
            </div>`;
        }).join('');
        
        console.log('✅ [COLAB] Renderização concluída!');
    } catch (e) {
        console.error('❌ [COLAB] Erro inesperado:', e);
        container.innerHTML = `<p style="text-align:center; color:#dc3545;">❌ Erro: ${e.message}</p>`;
    }
}

function filtrarColaboracao(filtro, btn) {
    filtroColaboracaoAtual = filtro;
    document.querySelectorAll('.btn-tab-apoio').forEach(b => b.style.background = '#f3f4f6');
    btn.style.background = '#e0e7ff'; // Cor de ativo
    carregarColaboracaoApoio();
}

// 2. Abrir Modal do Caso
async function abrirModalColaboracao(id) {
    casoAtualId = id;
    document.getElementById('modalColaboracaoApoio').style.display = 'flex';
    document.getElementById('colabChatArea').innerHTML = '<p style="text-align:center; color:#666;">Carregando histórico...</p>';
    
    const meuId = localStorage.getItem('professor_id') || sessionStorage.getItem('professor_id');

    // Busca dados do caso + comentários
    let { data: caso } = await supabase.from('apoio_pedagogico').select('*, alunos(nome_completo), turmas(nome)').eq('id', id).single();
    let { data: comentarios } = await supabase.from('apoio_comentarios').select('*').eq('apoio_id', id).order('created_at', { ascending: true });

    if (!caso) return;

    // Preenche Header
    document.getElementById('colabTitulo').innerText = `Caso: ${caso.alunos?.nome_completo || 'Aluno'}`;
    document.getElementById('colabSubtitulo').innerText = `Turma: ${caso.turmas?.nome || '?'} | AE: ${caso.ae_defasada || '-'}`;

    // Preenche Info
    document.getElementById('colabInfoAluno').innerHTML = `
        <strong>Nível de Defasagem:</strong> ${caso.nivel_defasagem}/5 <br>
        <strong>Tipo de Apoio:</strong> ${caso.tipo_apoio} <br>
        <strong>Observações Iniciais:</strong> ${caso.observacoes || 'Nenhuma.'}
    `;

    // Renderiza Chat
    const chatArea = document.getElementById('colabChatArea');
    if (!comentarios || comentarios.length === 0) {
        chatArea.innerHTML = '<p style="text-align:center; color:#999; font-style:italic;">Nenhuma observação registrada ainda. Seja o primeiro a comentar!</p>';
    } else {
        chatArea.innerHTML = comentarios.map(c => {
            const ehMeu = c.autor_id === meuId;
            const bg = ehMeu ? '#e0e7ff' : '#f3f4f6';
            const align = ehMeu ? 'flex-end' : 'flex-start';
            const autorLabel = c.autor_tipo === 'regular' ? '👩‍🏫 Regular' : '🧑‍🏫 Apoio';
            return `<div style="display:flex; flex-direction:column; align-items:${align};">
                <small style="color:#666; margin-bottom:2px;">${autorLabel} • ${new Date(c.created_at).toLocaleString('pt-BR')}</small>
                <div style="background:${bg}; padding:10px 14px; border-radius:12px; max-width:80%; word-wrap:break-word;">${c.mensagem}</div>
            </div>`;
        }).join('');
    }

    // Renderiza Botões de Aprovação
    const ehRegular = caso.professor_regular_id === meuId;
    const ehApoio = caso.professor_apoio_id === meuId;
    const areaAprov = document.getElementById('colabAprovacaoArea');
    
    if (caso.status_global === 'concluido') {
        areaAprov.innerHTML = '<span style="color:#10b981; font-weight:bold; font-size:16px;">✅ Caso Encerrado com Sucesso!</span>';
    } else {
        let html = '';
        // Botão Regular
        if (ehRegular) {
            const disabled = caso.aprovacao_regular ? 'disabled style="background:#ccc; cursor:not-allowed;"' : '';
            const texto = caso.aprovacao_regular ? '✅ Aprovado por você' : ' Concordo em encerrar (Regular)';
            html += `<button onclick="aprovarFechamento('regular')" ${disabled} style="padding:10px 20px; background:${caso.aprovacao_regular ? '#10b981' : '#3b82f6'}; color:white; border:none; border-radius:6px; cursor:pointer;">${texto}</button>`;
        }
        // Botão Apoio
        if (ehApoio) {
            const disabled = caso.aprovacao_apoio ? 'disabled style="background:#ccc; cursor:not-allowed;"' : '';
            const texto = caso.aprovacao_apoio ? '✅ Aprovado por você' : ' Concordo em encerrar (Apoio)';
            html += `<button onclick="aprovarFechamento('apoio')" ${disabled} style="padding:10px 20px; background:${caso.aprovacao_apoio ? '#10b981' : '#8b5cf6'}; color:white; border:none; border-radius:6px; cursor:pointer;">${texto}</button>`;
        }
        areaAprov.innerHTML = html;
    }
}

// 3. Enviar Comentário
async function enviarComentarioApoio() {
    const msg = document.getElementById('colabInputMsg').value.trim();
    if (!msg) return;

    const meuId = localStorage.getItem('professor_id') || sessionStorage.getItem('professor_id');
    
    // Descobre meu tipo neste caso
    let { data: caso } = await supabase.from('apoio_pedagogico').select('professor_regular_id').eq('id', casoAtualId).single();
    const meuTipo = (caso.professor_regular_id === meuId) ? 'regular' : 'apoio';

    const { error } = await supabase.from('apoio_comentarios').insert([{
        apoio_id: casoAtualId,
        autor_id: meuId,
        autor_tipo: meuTipo,
        mensagem: msg
    }]);

    if (error) { alert('Erro ao enviar: ' + error.message); return; }
    
    document.getElementById('colabInputMsg').value = '';
    abrirModalColaboracao(casoAtualId); // Recarrega modal
}

// 4. Aprovar Fechamento
async function aprovarFechamento(tipo) {
    if (!confirm('Confirma que o aluno recuperou a habilidade e o apoio pode ser encerrado?')) return;

    let updateData = {};
    if (tipo === 'regular') updateData.aprovacao_regular = true;
    if (tipo === 'apoio') updateData.aprovacao_apoio = true;

    // Busca estado atual para ver se fecha o caso
    let { data: caso } = await supabase.from('apoio_pedagogico').select('aprovacao_regular, aprovacao_apoio').eq('id', casoAtualId).single();
    
    if ((tipo === 'regular' && caso.aprovacao_apoio) || (tipo === 'apoio' && caso.aprovacao_regular)) {
        updateData.status_global = 'concluido';
        updateData.data_fechamento = new Date().toISOString();
    }

    const { error } = await supabase.from('apoio_pedagogico').update(updateData).eq('id', casoAtualId);
    
    if (error) { alert('Erro: ' + error.message); return; }
    
    alert('✅ Aprovação registrada!');
    abrirModalColaboracao(casoAtualId);
    carregarColaboracaoApoio(); // Atualiza lista fundo
}

function fecharModalColaboracao() {
    document.getElementById('modalColaboracaoApoio').style.display = 'none';
    casoAtualId = null;
}