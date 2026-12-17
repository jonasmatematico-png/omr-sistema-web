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
        // Busca os perfis NEE
        var r = await supabase.from('perfis_nee').select('*').order('created_at', { ascending: false });
        if (r.error) throw r.error;
        
        var perfis = r.data || [];
        if (perfis.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">📭 Nenhum aluno em acompanhamento.</p>';
            return;
        }
        
        // Busca TODOS os alunos (para fazer o "JOIN manual")
        var rAlunos = await supabase.from('alunos').select('id, nome_completo, numero_chamada');
        var todosAlunos = rAlunos.data || [];
        
        // Cria um mapa id → aluno
        var mapaAlunos = {};
        todosAlunos.forEach(function(a) { mapaAlunos[a.id] = a; });
        
        // Renderiza
        container.innerHTML = perfis.map(function(perfil) {
            // Tenta achar o nome em vários campos
            var alunoId = perfil.aluno_id || perfil.id_aluno || null;
            var aluno = alunoId ? mapaAlunos[alunoId] : null;
            var nome = aluno ? aluno.nome_completo : (perfil.nome || perfil.aluno_nome || 'Aluno #' + (perfil.id || '?'));
            var chamada = aluno && aluno.numero_chamada ? aluno.numero_chamada + '. ' : '';
            
            return '<div class="prova-item">' +
                '<div class="prova-item-info">' +
                    '<strong>' + escaparHTML(chamada + nome) + '</strong>' +
                    '<div class="prova-item-meta">Tipo: ' + (perfil.tipo_nee || 'Não informado') + ' | Nível: ' + (perfil.nivel_suporte || '-') + '</div>' +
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