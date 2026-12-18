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