// ========================================================================
// 📚 MÓDULO APOIO PEDAGÓGICO - OMR Sistema 2.0
// ========================================================================
console.log('📚 [APOIO] Módulo de Apoio Pedagógico carregado!');

// Variáveis globais do módulo
var apoioAlunos = [];
var apoioTurmas = [];

// ========================================================================
// 📋 FUNÇÃO: Carregar lista de alunos em apoio
// ========================================================================
async function carregarListaApoio() {
    console.log('📚 [APOIO] Carregando lista de alunos...');
    var container = document.getElementById('listaApoioContainer');
    if (!container) return;
    
    container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">⏳ Carregando...</p>';
    
    try {
        // Tenta buscar com JOIN na tabela alunos
        var r = await supabase
            .from('perfis_nee')
            .select('*, alunos(nome_completo, numero_chamada)')
            .order('created_at', { ascending: false });
        
        var dados = r.data || [];
        
        // Se o JOIN falhou, tenta sem JOIN
        if (r.error || dados.length === 0) {
            console.warn('⚠️ [APOIO] JOIN falhou, buscando sem relação...');
            var r2 = await supabase.from('perfis_nee').select('*').order('created_at', { ascending: false });
            dados = r2.data || [];
        }
        
        if (dados.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">📭 Nenhum aluno em acompanhamento.</p>';
            return;
        }
        
        // 🎯 FUNÇÃO INTELIGENTE: acha o nome em QUALQUER campo
        function pegarNome(a) {
            if (a.alunos && a.alunos.nome_completo) return a.alunos.nome_completo;
            if (a.aluno_nome) return a.aluno_nome;
            if (a.nome_aluno) return a.nome_aluno;
            if (a.nome) return a.nome;
            if (a.aluno_id) return 'Aluno #' + a.aluno_id;
            return 'Aluno #' + a.id;
        }
        
        container.innerHTML = dados.map(function(aluno) {
            var nome = pegarNome(aluno);
            var chamada = (aluno.alunos && aluno.alunos.numero_chamada) ? aluno.alunos.numero_chamada + '. ' : '';
            return '<div class="prova-item">' +
                '<div class="prova-item-info">' +
                    '<strong>' + escaparHTML(chamada + nome) + '</strong>' +
                    '<div class="prova-item-meta">Tipo: ' + (aluno.tipo_nee || 'Não informado') + ' | Nível: ' + (aluno.nivel_suporte || '-') + ' | Tempo extra: ' + (aluno.tempo_adicional || 0) + 'min</div>' +
                '</div>' +
                '<div style="display:flex;gap:6px;">' +
                    '<button class="btn btn-primary btn-sm" onclick="editarAlunoApoio(' + aluno.id + ')">✏️ Editar</button>' +
                    '<button class="btn btn-danger btn-sm" onclick="excluirAlunoApoio(' + aluno.id + ')">🗑️ Excluir</button>' +
                '</div>' +
            '</div>';
        }).join('');
        
        console.log('✅ [APOIO] ' + dados.length + ' alunos carregados');
    } catch (e) {
        console.error('❌ [APOIO] Erro:', e);
        container.innerHTML = '<p style="text-align: center; color: #dc3545;">❌ ' + e.message + '</p>';
    }
}

// ========================================================================
// 🏫 FUNÇÃO: Carregar turmas no select do Apoio
// ========================================================================
async function carregarTurmasApoio() {
    console.log('📚 [APOIO] Carregando turmas...');
    var select = document.getElementById('apoioTurma');
    if (!select) return;
    
    select.innerHTML = '<option value="">Carregando turmas...</option>';
    
    try {
        var r = await supabase.from('turmas').select('id, nome').order('nome');
        if (r.error) throw r.error;
        
        apoioTurmas = r.data || [];
        
        select.innerHTML = '<option value="">Selecione a turma...</option>' + 
            apoioTurmas.map(function(t) {
                return '<option value="' + t.id + '">' + t.nome + '</option>';
            }).join('');
        
        console.log('✅ [APOIO] ' + apoioTurmas.length + ' turmas carregadas');
    } catch (e) {
        console.error('❌ [APOIO] Erro ao carregar turmas:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 👤 FUNÇÃO: Carregar alunos quando a turma é selecionada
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
            alunos.map(function(a) {
                return '<option value="' + a.id + '">' + (a.numero_chamada || '') + '. ' + (a.nome_completo || 'Sem nome') + '</option>';
            }).join('');
    } catch (e) {
        console.error('❌ [APOIO] Erro ao carregar alunos:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 🤖 FUNÇÃO: Gerar reforço com IA
// ========================================================================
async function gerarReforcoIA() {
    var alunoId = document.getElementById('apoioAluno').value;
    var ae = document.getElementById('apoioAE').value.trim();
    var contexto = document.getElementById('apoioContexto').value.trim();
    var resultado = document.getElementById('apoioResultadoIA');
    
    if (!alunoId) {
        alert('⚠️ Selecione um aluno!');
        return;
    }
    if (!ae) {
        alert('⚠️ Informe a AE defasada!');
        return;
    }
    
    resultado.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">🤖 Gerando atividade de reforço...</p>';
    
    try {
        var r = await fetch(API_BASE_URL + '/api/gerar_reforco', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id_aluno: parseInt(alunoId),
                ae_defasada: ae,
                contexto: contexto
            })
        });
        
        var j = await r.json();
        
        if (j.sucesso && j.atividade) {
            resultado.innerHTML = '<div style="background: #f0f4ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea;">' +
                '<h4 style="color: #4A148C; margin-top: 0;">📝 Atividade de Reforço Gerada</h4>' +
                '<div style="white-space: pre-wrap; line-height: 1.8;">' + j.atividade + '</div>' +
                '<p style="text-align: right; font-size: 11px; color: #999; margin-top: 12px;">Gerado por IA</p>' +
                '</div>';
            alert('✅ Atividade gerada com sucesso!');
        } else {
            throw new Error(j.erro || 'Falha ao gerar');
        }
    } catch (e) {
        console.error('❌ [APOIO] Erro ao gerar reforço:', e);
        resultado.innerHTML = '<div style="padding: 20px; background: #ffe6e6; border-radius: 8px; color: #dc3545; text-align: center;">❌ Erro: ' + e.message + '</div>';
    }
}

// ========================================================================
// ✏️ FUNÇÃO: Editar aluno em apoio (placeholder)
// ========================================================================
function editarAlunoApoio(id) {
    alert('✏️ Editar aluno ID: ' + id + '\n\nFuncionalidade em construção!');
}

// ========================================================================
// 🗑️ FUNÇÃO: Excluir aluno em apoio (placeholder)
// ========================================================================
async function excluirAlunoApoio(id) {
    if (!confirm('Tem certeza que deseja excluir este aluno do apoio?')) return;
    
    try {
        var r = await supabase.from('perfis_nee').delete().eq('id', id);
        if (r.error) throw r.error;
        
        alert('✅ Aluno excluído do apoio!');
        carregarListaApoio(); // Recarrega a lista
    } catch (e) {
        console.error('❌ [APOIO] Erro ao excluir:', e);
        alert('❌ Erro ao excluir: ' + e.message);
    }
}

// ========================================================================
// 🚪 FUNÇÃO: Abrir modal de novo aluno em apoio (placeholder)
// ========================================================================
function abrirModalNovoApoio() {
    alert('➕ Novo aluno em apoio\n\nFuncionalidade em construção!\n\nUse o módulo "Inclusão → Perfis de Alunos" para cadastrar perfis NEE.');
}

console.log('✅ [APOIO] Todas as funções carregadas!');