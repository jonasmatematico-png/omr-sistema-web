// ========================================================================
// 📚 MÓDULO APOIO PEDAGÓGICO - OMR Sistema 2.0 (VERSÃO COMPLETA)
// ========================================================================
console.log('📚 [APOIO] Módulo de Apoio Pedagógico carregado!');

// 🔔 Carrega o badge após 2 segundos (espera o DOM estabilizar)
setTimeout(function () {
    if (typeof atualizarBadgeApoio === 'function') {
        atualizarBadgeApoio();
    }
}, 2000);

// 🛡️ Guarda contra chamadas simultâneas
var carregandoColab = false;
var carregandoListaApoio = false;

var apoioAlunos = [];
var apoioTurmas = [];

// ========================================================================
// 📋 Carregar lista de alunos em apoio
// ========================================================================
async function carregarListaApoio() {
    console.log('📚 [APOIO] Carregando lista de casos...');
    var container = document.getElementById('listaApoioContainer');
    if (!container) return;

    container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">⏳ Carregando...</p>';

    var meuId = localStorage.getItem('sb_uid');

    try {
        var r = await supabase
            .from('apoio_pedagogico')
            .select('*')
            .or('professor_regular_id.eq.' + meuId + ',professor_apoio_id.eq.' + meuId + ',criado_por.eq.' + meuId)
            .order('created_at', { ascending: false });

        if (r.error) throw r.error;

        var perfis = r.data || [];

        if (perfis.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">📭 Nenhum aluno em acompanhamento. Clique em "➕ Novo Aluno em Apoio" para começar!</p>';
            return;
        }

        // Busca alunos, turmas e professores para montar os nomes
        var rAlunos = await supabase.from('alunos').select('id, nome_completo, numero_chamada');
        var mapaAlunos = {};
        (rAlunos.data || []).forEach(a => mapaAlunos[a.id] = a);

        var rTurmas = await supabase.from('turmas').select('id, nome');
        var mapaTurmas = {};
        (rTurmas.data || []).forEach(t => mapaTurmas[t.id] = t);

        var rProfs = await supabase.from('perfis').select('id, nome_completo');
        var mapaProfs = {};
        (rProfs.data || []).forEach(p => mapaProfs[p.id] = p);

        container.innerHTML = perfis.map(function (perfil) {
            var aluno = mapaAlunos[perfil.aluno_id];
            var turma = mapaTurmas[perfil.turma_id];
            var profApoio = mapaProfs[perfil.professor_apoio_id];
            var nome = aluno ? aluno.nome_completo : 'Aluno não identificado';
            var chamada = aluno && aluno.numero_chamada ? aluno.numero_chamada + '. ' : '';
            var turmaNome = turma ? turma.nome : '?';
            var apoioNome = profApoio ? profApoio.nome_completo : 'Não definido';
            var vinculoNee = perfil.vinculo_nee ? ' <span style="background:#fef3c7; color:#92400e; padding:2px 6px; border-radius:4px; font-size:11px;">🧩 Também NEE</span>' : '';
            var statusCor = perfil.status_global === 'concluido' ? '#10b981' : (perfil.status_global === 'em_andamento' ? '#f59e0b' : '#3b82f6');

            return '<div class="prova-item" style="display:flex; justify-content:space-between; align-items:center; padding:15px; border-bottom:1px solid #eee;">' +
                '<div>' +
                '<strong style="font-size:16px;">' + escaparHTML(chamada + nome) + vinculoNee + '</strong>' +
                '<div style="color:#666; font-size:13px; margin-top:4px;">' +
                '🏫 ' + turmaNome + ' | ' +
                '🎯 ' + (perfil.ae_defasada || 'AE não informada') + ' | ' +
                '📊 Nível: ' + (perfil.nivel_defasagem || '-') + ' | ' +
                '📋 ' + (perfil.tipo_apoio || 'reforço') +
                '</div>' +
                '<div style="color:#888; font-size:12px; margin-top:2px;">🧑‍🏫 Apoio: ' + escaparHTML(apoioNome) + '</div>' +
                '</div>' +
                '<div style="text-align:right;">' +
                '<span style="background:' + statusCor + '; color:white; padding:4px 8px; border-radius:12px; font-size:11px; text-transform:uppercase;">' + (perfil.status_global || 'aberto').replace('_', ' ') + '</span>' +
                '<div style="display:flex; gap:6px; margin-top:8px; justify-content:flex-end;">' +
                '<button class="btn btn-primary btn-sm" onclick="editarAlunoApoio(\'' + perfil.id + '\')">✏️ Editar</button>' +
                '<button class="btn btn-danger btn-sm" onclick="excluirAlunoApoio(\'' + perfil.id + '\')">🗑️ Excluir</button>' +
                '</div>' +
                '</div>' +
                '</div>';
        }).join('');

        console.log('✅ [APOIO] ' + perfis.length + ' casos carregados');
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
    document.getElementById('modalApoioTitulo').textContent = '➕ Novo Aluno em Apoio Pedagógico';
    document.getElementById('apoioAlunoTipo').value = 'reforço';
    document.getElementById('apoioAlunoNivel').value = '3';
    document.getElementById('apoioAlunoAE').value = '';
    document.getElementById('apoioAlunoObs').value = '';
    document.getElementById('apoioAlunoStatus').value = 'aberto';
    document.getElementById('apoioAlunoVinculoNee').checked = false;

    // Carrega turmas E professores
    await carregarTurmasSelectApoio();
    await carregarProfessoresSelectApoio();

    document.getElementById('modalApoioAluno').style.display = 'block';
}

// ========================================================================
// ✏️ Abrir modal de EDITAR aluno
// ========================================================================
async function editarAlunoApoio(id) {
    console.log('✏️ [APOIO] Editando caso:', id);

    var r = await supabase.from('apoio_pedagogico').select('*').eq('id', id).single();
    if (r.error) {
        alert('❌ Erro ao buscar: ' + r.error.message);
        return;
    }

    var perfil = r.data;

    document.getElementById('apoioAlunoId').value = perfil.id;
    document.getElementById('modalApoioTitulo').textContent = '✏️ Editar Caso de Apoio';
    document.getElementById('apoioAlunoTipo').value = perfil.tipo_apoio || 'reforço';
    document.getElementById('apoioAlunoNivel').value = perfil.nivel_defasagem || '3';
    document.getElementById('apoioAlunoAE').value = perfil.ae_defasada || '';
    document.getElementById('apoioAlunoObs').value = perfil.observacoes || '';
    document.getElementById('apoioAlunoStatus').value = perfil.status_global || 'aberto';
    document.getElementById('apoioAlunoVinculoNee').checked = perfil.vinculo_nee || false;

    await carregarTurmasSelectApoio();
    await carregarProfessoresSelectApoio();

    if (perfil.turma_id) {
        document.getElementById('apoioAlunoTurma').value = perfil.turma_id;
        await carregarAlunosSelectApoio();
        if (perfil.aluno_id) {
            document.getElementById('apoioAlunoSelect').value = perfil.aluno_id;
        }
    }

    if (perfil.professor_apoio_id) {
        document.getElementById('apoioAlunoProfessorApoio').value = perfil.professor_apoio_id;
    }

    document.getElementById('modalApoioAluno').style.display = 'block';
}

// ========================================================================
// 💾 Salvar aluno (novo ou edição)
// ========================================================================
async function salvarAlunoApoio() {
    var id = document.getElementById('apoioAlunoId').value;
    var alunoId = document.getElementById('apoioAlunoSelect').value;
    var turmaId = document.getElementById('apoioAlunoTurma').value;
    var profApoioId = document.getElementById('apoioAlunoProfessorApoio').value;
    var tipo = document.getElementById('apoioAlunoTipo').value;
    var nivel = document.getElementById('apoioAlunoNivel').value;
    var ae = document.getElementById('apoioAlunoAE').value;
    var obs = document.getElementById('apoioAlunoObs').value;
    var status = document.getElementById('apoioAlunoStatus').value;
    var vinculoNee = document.getElementById('apoioAlunoVinculoNee').checked;
    var meuId = localStorage.getItem('sb_uid');

    if (!alunoId) { alert('⚠️ Selecione um aluno!'); return; }
    if (!turmaId) { alert('⚠️ Selecione uma turma!'); return; }
    if (!profApoioId) { alert('⚠️ Selecione o professor de apoio!'); return; }

    var dados = {
        aluno_id: parseInt(alunoId),
        turma_id: parseInt(turmaId),
        criado_por: meuId,
        professor_regular_id: meuId, // quem criou = dono da turma
        professor_apoio_id: profApoioId, // quem atende no contraturno
        tipo_apoio: tipo,
        nivel_defasagem: parseInt(nivel),
        ae_defasada: ae,
        observacoes: obs,
        status_global: status,
        vinculo_nee: vinculoNee,
        aprovacao_regular: false,
        aprovacao_apoio: false
    };

    try {
        var r;
        if (id) {
            r = await supabase.from('apoio_pedagogico').update(dados).eq('id', id);
        } else {
            r = await supabase.from('apoio_pedagogico').insert([dados]);
        }

        if (r.error) throw r.error;

        alert('✅ Aluno em apoio salvo com sucesso!');
        fecharModalApoio();
        carregarListaApoio();
    } catch (e) {
        console.error('❌ [APOIO] Erro ao salvar:', e);
        alert('❌ Erro ao salvar: ' + e.message);
    }
}

async function excluirAlunoApoio(id) {
    console.log('🗑️ [EXCLUIR] Chamado com ID:', id);

    if (!confirm('⚠️ Tem certeza que deseja excluir este caso?')) return;

    try {
        await supabase.from('apoio_atividades').delete().eq('apoio_id', id);
        await supabase.from('apoio_comentarios').delete().eq('apoio_id', id);

        const { error } = await supabase.from('apoio_pedagogico').delete().eq('id', id);

        if (error) {
            alert('❌ Erro: ' + error.message);
            return;
        }

        alert('✅ Caso excluído!');
        carregarListaApoio();
        carregarColaboracaoApoio();
        atualizarBadgeApoio();
    } catch (e) {
        alert('❌ Erro: ' + e.message);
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
            body: JSON.stringify({ id_aluno: alunoId, ae_defasada: ae, contexto: contexto })
        });

        var j = await r.json();

        if (j.sucesso && j.atividade) {
            // 🎯 NOVO: Adiciona botão de salvar ao lado da atividade
            resultado.innerHTML =
                '<div style="background: #f0f4ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">' +
                '<h4 style="color: #4A148C; margin: 0;">📝 Atividade de Reforço Gerada</h4>' +
                '<button onclick="salvarAtividadeNoCaso(\'' + alunoId + '\', \'' + ae.replace(/'/g, "\\'") + '\', \'' + contexto.replace(/'/g, "\\'") + '\')" ' +
                'style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:13px;">' +
                '💾 Salvar no caso do aluno' +
                '</button>' +
                '</div>' +
                '<div style="white-space: pre-wrap; line-height: 1.8;">' + j.atividade + '</div>' +
                '<p style="text-align: right; font-size: 11px; color: #999; margin-top: 12px;">Gerado por IA • ' + new Date().toLocaleString('pt-BR') + '</p>' +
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

var filtroColaboracaoAtual = 'meus';
var casoAtualId = null;

// 1. Carregar a lista de casos
async function carregarColaboracaoApoio() {
    if (carregandoColab) {
        console.log('⏳ [COLAB] Já está carregando, ignorando...');
        return;
    }
    carregandoColab = true;

    console.log('🤝 [COLAB] Iniciando carregamento...');
    const container = document.getElementById('listaColaboracaoContainer');
    if (!container) {
        console.error('❌ [COLAB] Container não encontrado!');
        carregandoColab = false;
        return;
    }
    container.innerHTML = '<p style="text-align:center; color:#666;">⏳ Carregando casos...</p>';

    const meuId = localStorage.getItem('sb_uid');
    console.log('👤 [COLAB] Meu ID:', meuId);

    if (!meuId) {
        container.innerHTML = '<p style="text-align:center; color:#dc3545;">❌ Professor não identificado.</p>';
        carregandoColab = false;
        return;
    }

    try {
        let { data: casos, error } = await supabase
            .from('apoio_pedagogico')
            .select('*, alunos(nome_completo, numero_chamada), turmas(nome)')
            .or(`professor_regular_id.eq.${meuId},professor_apoio_id.eq.${meuId}`)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('❌ [COLAB] Erro na query:', error);
            container.innerHTML = `<p style="text-align:center; color:#dc3545;">❌ Erro: ${error.message}</p>`;
            carregandoColab = false;
            return;
        }

        console.log('📦 [COLAB] Casos recebidos:', casos?.length || 0);

        if (!casos || casos.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhum caso nesta categoria.</p>';
            carregandoColab = false;
            return;
        }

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
            carregandoColab = false;
            return;
        }

        container.innerHTML = casosFiltrados.map(c => {
            const nomeAluno = c.alunos?.nome_completo || 'Aluno não identificado';
            const turma = c.turmas?.nome || '?';
            const statusCor = c.status_global === 'concluido' ? '#10b981' : (c.status_global === 'em_andamento' ? '#f59e0b' : '#3b82f6');

            return `<div class="card-caso-colab" data-caso-id="${c.id}" style="display:flex; justify-content:space-between; align-items:center; padding:15px; border-bottom:1px solid #eee; cursor:pointer; transition:background 0.2s;">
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

        document.querySelectorAll('.card-caso-colab').forEach(card => {
            card.addEventListener('click', function () {
                const casoId = this.getAttribute('data-caso-id');
                console.log('🖱️ [COLAB] Clique no caso:', casoId);
                window.abrirModalColaboracao(casoId);
            });
            card.addEventListener('mouseover', function () { this.style.background = '#f3f4f6'; });
            card.addEventListener('mouseout', function () { this.style.background = 'white'; });
        });

        console.log('✅ [COLAB] Renderização concluída!');
    } catch (e) {
        console.error('❌ [COLAB] Erro inesperado:', e);
        container.innerHTML = `<p style="text-align:center; color:#dc3545;">❌ Erro: ${e.message}</p>`;
    } finally {
        carregandoColab = false;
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
    console.log('🚪 [COLAB] Abrindo modal do caso:', id);
    casoAtualId = id;

    const modal = document.getElementById('modalColaboracaoApoio');
    if (!modal) {
        console.error('❌ [COLAB] Modal NÃO encontrado no DOM! Provavelmente está dentro de uma view hidden. Mova para antes do </body>');
        alert('⚠️ Modal não encontrado no HTML. Verifique se ele está FORA das views, antes do </body>');
        return;
    }

    modal.style.display = 'flex';
    document.getElementById('colabChatArea').innerHTML = '<p style="text-align:center; color:#666;">Carregando histórico...</p>';
    console.log('✅ [COLAB] Modal aberto (display:flex)');

    const meuId = localStorage.getItem('sb_uid');

    // 🎯 Tenta com JOIN; se falhar, tenta SEM JOIN (fallback)
    let caso = null;
    let r = await supabase
        .from('apoio_pedagogico')
        .select('*, alunos(nome_completo), turmas(nome)')
        .eq('id', id)
        .single();

    if (r.error || !r.data) {
        console.warn('⚠️ [COLAB] JOIN falhou:', r.error?.message, '→ tentando sem JOIN');
        r = await supabase.from('apoio_pedagogico').select('*').eq('id', id).single();
    }

    caso = r.data;
    if (!caso) {
        console.error('❌ [COLAB] Caso não encontrado mesmo sem JOIN:', r.error);
        document.getElementById('colabChatArea').innerHTML = '<p style="text-align:center; color:#dc3545;">❌ Caso não encontrado</p>';
        return;
    }
    console.log('✅ [COLAB] Caso carregado:', caso.alunos?.nome_completo || 'aluno sem nome');

    // Preenche Header
    document.getElementById('colabTitulo').innerText = 'Caso: ' + (caso.alunos?.nome_completo || 'Aluno');
    document.getElementById('colabSubtitulo').innerText = 'Turma: ' + (caso.turmas?.nome || '?') + ' | AE: ' + (caso.ae_defasada || '-');

    // Preenche Info
    document.getElementById('colabInfoAluno').innerHTML =
        '<strong>Nível de Defasagem:</strong> ' + (caso.nivel_defasagem || '-') + '/5 <br>' +
        '<strong>Tipo de Apoio:</strong> ' + (caso.tipo_apoio || '-') + ' <br>' +
        '<strong>Observações Iniciais:</strong> ' + (caso.observacoes || 'Nenhuma.') + ' <br>' +
        (caso.vinculo_nee ? '<strong>🧩 Também tem perfil NEE</strong>' : '');

    // Busca comentários
    const { data: comentarios, error: errCom } = await supabase
        .from('apoio_comentarios')
        .select('*')
        .eq('apoio_id', id)
        .order('created_at', { ascending: true });

    if (errCom) console.error('❌ [COLAB] Erro ao buscar comentários:', errCom);

    const chatArea = document.getElementById('colabChatArea');
    if (!comentarios || comentarios.length === 0) {
        chatArea.innerHTML = '<p style="text-align:center; color:#999; font-style:italic;">Nenhuma observação registrada ainda. Seja o primeiro a comentar!</p>';
    } else {
        chatArea.innerHTML = comentarios.map(c => {
            const ehMeu = c.autor_id === meuId;
            const bg = ehMeu ? '#e0e7ff' : '#f3f4f6';
            const align = ehMeu ? 'flex-end' : 'flex-start';
            const autorLabel = c.autor_tipo === 'regular' ? '👩‍🏫 Sala Regular' : '🧑‍🏫 Apoio';
            return '<div style="display:flex; flex-direction:column; align-items:' + align + ';">' +
                '<small style="color:#666; margin-bottom:2px;">' + autorLabel + ' • ' + new Date(c.created_at).toLocaleString('pt-BR') + '</small>' +
                '<div style="background:' + bg + '; padding:10px 14px; border-radius:12px; max-width:80%; word-wrap:break-word;">' + c.mensagem + '</div>' +
                '</div>';
        }).join('');
    }

    // Botões de aprovação
    const ehRegular = caso.professor_regular_id === meuId;
    const ehApoio = caso.professor_apoio_id === meuId;
    const areaAprov = document.getElementById('colabAprovacaoArea');

    if (caso.status_global === 'concluido') {
        areaAprov.innerHTML = '<span style="color:#10b981; font-weight:bold; font-size:16px;">✅ Caso Encerrado com Sucesso!</span>';
    } else {
        let html = '';
        if (ehRegular) {
            const dis = caso.aprovacao_regular ? 'disabled style="background:#10b981; color:white; border:none; border-radius:6px; padding:10px 20px;"' : 'style="background:#3b82f6; color:white; border:none; border-radius:6px; padding:10px 20px; cursor:pointer;"';
            html += '<button onclick="window.aprovarFechamento(\'regular\')" ' + dis + '>' + (caso.aprovacao_regular ? '✅ Aprovado (Regular)' : '✔️ Concordo em encerrar (Regular)') + '</button>';
        }
        if (ehApoio) {
            const dis = caso.aprovacao_apoio ? 'disabled style="background:#10b981; color:white; border:none; border-radius:6px; padding:10px 20px;"' : 'style="background:#8b5cf6; color:white; border:none; border-radius:6px; padding:10px 20px; cursor:pointer;"';
            html += '<button onclick="window.aprovarFechamento(\'apoio\')" ' + dis + '>' + (caso.aprovacao_apoio ? '✅ Aprovado (Apoio)' : '✔️ Concordo em encerrar (Apoio)') + '</button>';
        }
        if (!ehRegular && !ehApoio) {
            html = '<span style="color:#999;">Você não é parte deste caso.</span>';
        }
        areaAprov.innerHTML = html;
    }
    // 📊 Carrega as notas do aluno
    if (caso.aluno_id && caso.turma_id) {
        carregarNotasAlunoModal(caso.aluno_id, caso.turma_id);
    }
    // 📈 Carrega o gráfico de evolução
    if (caso.aluno_id && caso.turma_id) {
        carregarGraficoEvolucao(caso.aluno_id, caso.turma_id);
    }

    // 📝 Carrega as atividades de IA salvas no caso
    carregarAtividadesDoCaso(caso.id);
    // 📝 Carrega o plano de recuperação
    carregarPlanoDoCaso(caso.id);
    console.log('✅ [COLAB] Modal preenchido com sucesso!');
}

// 3. Enviar Comentário
async function enviarComentarioApoio() {
    const msg = document.getElementById('colabInputMsg').value.trim();
    if (!msg) return;

    const meuId = localStorage.getItem('sb_uid');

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
    // Atualiza o badge após enviar comentário
    if (typeof atualizarBadgeApoio === 'function') atualizarBadgeApoio();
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
    // Atualiza o badge após aprovar
    if (typeof atualizarBadgeApoio === 'function') atualizarBadgeApoio();
}

// ========================================================================
// 🧑‍🏫 Carregar lista de professores no select de "Professor de Apoio"
// ========================================================================
async function carregarProfessoresSelectApoio() {
    var select = document.getElementById('apoioAlunoProfessorApoio');
    if (!select) return;

    select.innerHTML = '<option value="">Carregando professores...</option>';

    try {
        var r = await supabase
            .from('perfis')
            .select('id, nome_completo, email, tipo_usuario')
            .in('tipo_usuario', ['professor', 'gestor', 'admin', 'coordenador', 'aee'])
            .order('nome_completo');

        if (r.error) throw r.error;

        var professores = r.data || [];
        var meuId = localStorage.getItem('sb_uid');

        select.innerHTML = '<option value="">Selecione o professor de apoio...</option>' +
            professores.map(function (p) {
                var ehEu = p.id === meuId ? ' (você)' : '';
                return '<option value="' + p.id + '">' + (p.nome_completo || p.email) + ehEu + '</option>';
            }).join('');

        console.log('✅ [APOIO] ' + professores.length + ' professores carregados');
    } catch (e) {
        console.error('❌ [APOIO] Erro ao carregar professores:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 📊 ITEM 13: CARREGAR NOTAS DO ALUNO NO MODAL
// ========================================================================
async function carregarNotasAlunoModal(alunoId, turmaId) {
    console.log('📊 [NOTAS] Iniciando - aluno:', alunoId, 'turma:', turmaId);
    const container = document.getElementById('colabNotasLista');
    if (!container) return;

    container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">⏳ Carregando...</p>';

    try {
        // 🎯 ETAPA 1: Buscar IDs das avaliações da turma
        console.log('📊 [NOTAS] Etapa 1: buscando avaliações da turma...');
        const { data: avaliacoes, error: errAv } = await supabase
            .from('avaliacoes')
            .select('id, nome, bimestre, data_prova, modo_correcao')
            .eq('id_turma', turmaId)
            .order('data_prova', { ascending: false });

        if (errAv) {
            console.error('❌ [NOTAS] Erro ao buscar avaliações:', errAv);
            container.innerHTML = '<p style="color:#dc3545; font-size:13px;">⚠️ Erro ao buscar avaliações: ' + errAv.message + '</p>';
            return;
        }

        console.log('📊 [NOTAS] Etapa 1 OK:', avaliacoes?.length || 0, 'avaliações encontradas');

        if (!avaliacoes || avaliacoes.length === 0) {
            container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">📭 Nenhuma avaliação registrada para esta turma.</p>';
            return;
        }

        // Pega só os IDs
        const idsAvaliacoes = avaliacoes.map(a => a.id);
        console.log('📊 [NOTAS] IDs das avaliações:', idsAvaliacoes);

        // 🎯 ETAPA 2: Buscar resultados do aluno nessas avaliações
        console.log('📊 [NOTAS] Etapa 2: buscando resultados do aluno...');
        const { data: resultados, error: errRes } = await supabase
            .from('resultados')
            .select('*')
            .eq('id_aluno', alunoId)
            .in('id_avaliacao', idsAvaliacoes)
            .order('id', { ascending: false });

        if (errRes) {
            console.error('❌ [NOTAS] Erro ao buscar resultados:', errRes);
            container.innerHTML = '<p style="color:#dc3545; font-size:13px;">⚠️ Erro ao buscar resultados: ' + errRes.message + '</p>';
            return;
        }

        console.log('📊 [NOTAS] Etapa 2 OK:', resultados?.length || 0, 'resultados encontrados');

        if (!resultados || resultados.length === 0) {
            container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">📭 Nenhuma avaliação registrada para este aluno nesta turma.</p>';
            return;
        }

        // 🎯 ETAPA 3: Montar mapa de avaliações para exibir os nomes
        const mapaAvaliacoes = {};
        avaliacoes.forEach(a => { mapaAvaliacoes[a.id] = a; });

        // 🎯 RENDERIZAR
        container.innerHTML = '<div style="display:flex; flex-direction:column; gap:8px;">' +
            resultados.map(r => {
                const prova = mapaAvaliacoes[r.id_avaliacao];
                const nota = r.nota_final !== null ? parseFloat(r.nota_final).toFixed(1) : '-';
                const perc = r.percentual_acerto !== null ? parseFloat(r.percentual_acerto).toFixed(0) + '%' : '-';
                const nivel = r.nivel_saeb || '-';
                const data = r.data_correcao ? new Date(r.data_correcao).toLocaleDateString('pt-BR') : '-';
                const bimestre = prova?.bimestre ? prova.bimestre + 'º Bim' : '';

                let corNota = '#10b981';
                if (r.percentual_acerto < 50) corNota = '#dc3545';
                else if (r.percentual_acerto < 70) corNota = '#f59e0b';

                return '<div style="padding:10px; background:#f9fafb; border-radius:6px; border-left:3px solid ' + corNota + ';">' +
                    '<div style="display:flex; justify-content:space-between; align-items:center;">' +
                    '<strong style="font-size:13px;">' + (prova?.nome || 'Avaliação #' + r.id_avaliacao) + '</strong>' +
                    '<span style="background:' + corNota + '; color:white; padding:2px 8px; border-radius:10px; font-size:12px; font-weight:bold;">' + nota + ' pts</span>' +
                    '</div>' +
                    '<div style="font-size:12px; color:#666; margin-top:4px; display:flex; gap:10px; flex-wrap:wrap;">' +
                    '<span>📅 ' + data + '</span>' +
                    (bimestre ? '<span>📆 ' + bimestre + '</span>' : '') +
                    '<span>🎯 ' + perc + ' acerto</span>' +
                    '<span>📊 Nível: ' + nivel + '</span>' +
                    '</div>' +
                    (r.devolutiva ? '<div style="font-size:12px; color:#4b5563; margin-top:4px; font-style:italic; border-top:1px solid #e5e7eb; padding-top:4px;">💬 ' + r.devolutiva + '</div>' : '') +
                    '</div>';
            }).join('') +
            '</div>';

        console.log('✅ [NOTAS] Renderização concluída!');
    } catch (e) {
        console.error('❌ [NOTAS] Erro inesperado:', e);
        container.innerHTML = '<p style="color:#dc3545; font-size:13px;">❌ Erro: ' + e.message + '</p>';
    }
}

// ========================================================================
// 💾 ITEM 8: SALVAR ATIVIDADE GERADA PELA IA NO CASO DE APOIO
// ========================================================================
async function salvarAtividadeNoCaso(alunoId, ae, contexto) {
    console.log('💾 [ATIVIDADE] Salvando atividade no caso do aluno:', alunoId);

    const meuId = localStorage.getItem('sb_uid');

    // 🎯 ETAPA 1: Descobrir o ID do caso de apoio deste aluno
    const { data: caso, error: errCaso } = await supabase
        .from('apoio_pedagogico')
        .select('id, aluno_id')
        .eq('aluno_id', parseInt(alunoId))
        .or(`professor_regular_id.eq.${meuId},professor_apoio_id.eq.${meuId}`)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

    if (errCaso || !caso) {
        alert('⚠️ Não encontrei um caso de apoio aberto para este aluno. Crie um caso primeiro em "Alunos em Acompanhamento".');
        console.error('❌ [ATIVIDADE] Erro ao buscar caso:', errCaso);
        return;
    }

    console.log('✅ [ATIVIDADE] Caso encontrado:', caso.id);

    // 🎯 ETAPA 2: Pegar o texto da atividade gerada
    const divAtividade = document.querySelector('#apoioResultadoIA > div > div[style*="white-space"]');
    if (!divAtividade) {
        alert('⚠️ Não encontrei a atividade gerada na tela.');
        return;
    }
    const atividadeTexto = divAtividade.innerText;

    // 🎯 ETAPA 3: Montar o prompt usado (para auditoria)
    const promptUsado = `Você é um professor especialista em recuperação de aprendizagem. Gere uma atividade de reforço personalizada. AE defasada: ${ae}. Contexto: ${contexto || 'Sem contexto adicional'}.`;

    // 🎯 ETAPA 4: Salvar no Supabase
    const { error: errInsert } = await supabase
        .from('apoio_atividades')
        .insert([{
            apoio_id: caso.id,
            professor_id: meuId,
            ae_defasada: ae,
            contexto: contexto,
            atividade_texto: atividadeTexto,
            modelo_ia: 'qwen/qwen3.8-27b',
            prompt_usado: promptUsado
        }]);

    if (errInsert) {
        console.error('❌ [ATIVIDADE] Erro ao salvar:', errInsert);
        alert('❌ Erro ao salvar: ' + errInsert.message);
        return;
    }

    console.log('✅ [ATIVIDADE] Atividade salva com sucesso!');
    alert('✅ Atividade salva no caso do aluno!\n\nAgora o outro professor pode vê-la na aba de Colaboração.');

    // 🎯 ETAPA 5: Mudar status do caso para "em_andamento" automaticamente
    await supabase
        .from('apoio_pedagogico')
        .update({ status_global: 'em_andamento' })
        .eq('id', caso.id)
        .eq('status_global', 'aberto'); // só muda se ainda estiver aberto

    // 🎯 ETAPA 6: Desabilitar o botão para não duplicar
    const btnSalvar = document.querySelector('#apoioResultadoIA button[onclick*="salvarAtividadeNoCaso"]');
    if (btnSalvar) {
        btnSalvar.textContent = '✅ Salva!';
        btnSalvar.style.background = '#6b7280';
        btnSalvar.disabled = true;
    }
}

// ========================================================================
// 📝 ITEM 8: CARREGAR ATIVIDADES SALVAS NO CASO
// ========================================================================
async function carregarAtividadesDoCaso(casoId) {
    console.log('📝 [ATIVIDADES] Carregando atividades do caso:', casoId);

    // Cria a seção no modal (se não existir)
    let container = document.getElementById('colabAtividadesArea');
    if (!container) {
        // Cria a seção dinamicamente entre o Histórico de Notas e o Chat
        const chatArea = document.getElementById('colabChatArea');
        if (!chatArea) return;

        container = document.createElement('div');
        container.id = 'colabAtividadesArea';
        container.style.cssText = 'background:white; padding:15px; border-radius:8px; margin-bottom:20px; border-left:4px solid #8b5cf6;';
        chatArea.parentNode.insertBefore(container, chatArea);
    }

    container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">⏳ Carregando atividades...</p>';

    try {
        const { data: atividades, error } = await supabase
            .from('apoio_atividades')
            .select('*')
            .eq('apoio_id', casoId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('❌ [ATIVIDADES] Erro:', error);
            container.innerHTML = '<p style="color:#dc3545; font-size:13px;">⚠️ Erro ao carregar atividades.</p>';
            return;
        }

        if (!atividades || atividades.length === 0) {
            container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">📭 Nenhuma atividade de reforço gerada ainda para este caso.</p>';
            return;
        }

        container.innerHTML =
            '<h4 style="margin:0 0 10px 0; color:#5b21b6; font-size:14px;">📝 Atividades de Reforço Geradas (' + atividades.length + ')</h4>' +
            '<div style="display:flex; flex-direction:column; gap:10px;">' +
            atividades.map((a, idx) => {
                const data = new Date(a.created_at).toLocaleString('pt-BR');
                const preview = a.atividade_texto.substring(0, 200) + (a.atividade_texto.length > 200 ? '...' : '');
                return '<div style="padding:12px; background:#f5f3ff; border-radius:6px; border-left:3px solid #8b5cf6;">' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">' +
                    '<strong style="font-size:13px; color:#5b21b6;">Atividade #' + (atividades.length - idx) + '</strong>' +
                    '<span style="font-size:11px; color:#666;">📅 ' + data + '</span>' +
                    '</div>' +
                    '<div style="font-size:12px; color:#666; margin-bottom:6px;">' +
                    '🎯 AE: ' + (a.ae_defasada || '-') + ' | 🤖 Modelo: ' + (a.modelo_ia || 'IA') +
                    '</div>' +
                    '<details style="font-size:12px; color:#4b5563;">' +
                    '<summary style="cursor:pointer; font-weight:600; color:#6d28d9;">Ver atividade completa</summary>' +
                    '<div style="white-space:pre-wrap; margin-top:8px; padding:8px; background:white; border-radius:4px; max-height:300px; overflow-y:auto;">' + a.atividade_texto + '</div>' +
                    '</details>' +
                    '</div>';
            }).join('') +
            '</div>';

        console.log('✅ [ATIVIDADES] ' + atividades.length + ' atividades carregadas');
    } catch (e) {
        console.error('❌ [ATIVIDADES] Erro inesperado:', e);
        container.innerHTML = '<p style="color:#dc3545; font-size:13px;">❌ Erro: ' + e.message + '</p>';
    }
}

// ========================================================================
// 🔔 ITEM 9: BADGE DE NOTIFICAÇÃO NO MENU
// ========================================================================
// ========================================================================
// 🔔 ITEM 9: BADGE - Some quando o professor ABRE a View de Colaboração
// ========================================================================
async function atualizarBadgeApoio(forcarVisao = false) {
    console.log('🔔 [BADGE] Verificando notificações... forcarVisao:', forcarVisao);
    const badge = document.getElementById('badgeApoioColab');
    if (!badge) return;

    const meuId = localStorage.getItem('sb_uid');
    if (!meuId) return;

    try {
        // Se forcarVisao = true, significa que o professor abriu a view
        // Então zera o badge imediatamente
        if (forcarVisao) {
            console.log('👁️ [BADGE] Professor abriu a view, zerando badge');
            badge.style.display = 'none';
            badge.textContent = '0';
            return;
        }

        // Caso contrário, conta as notificações pendentes
        const { data: casos, error } = await supabase
            .from('apoio_pedagogico')
            .select('id, professor_regular_id, professor_apoio_id, aprovacao_regular, aprovacao_apoio, status_global')
            .or(`professor_regular_id.eq.${meuId},professor_apoio_id.eq.${meuId}`)
            .neq('status_global', 'concluido');

        if (error) throw error;

        let notificacoesPendentes = 0;

        if (casos) {
            casos.forEach(c => {
                const ehRegular = c.professor_regular_id === meuId;
                const minhaAprovacao = ehRegular ? c.aprovacao_regular : c.aprovacao_apoio;
                const aprovacaoOutro = ehRegular ? c.aprovacao_apoio : c.aprovacao_regular;

                // Se o outro já aprovou e eu ainda não -> Notificação pendente
                if (aprovacaoOutro && !minhaAprovacao) {
                    notificacoesPendentes++;
                }
            });
        }

        console.log('🔔 [BADGE] Notificações pendentes:', notificacoesPendentes);

        if (notificacoesPendentes > 0) {
            badge.textContent = notificacoesPendentes > 99 ? '99+' : notificacoesPendentes;
            badge.style.display = 'inline-block';
            badge.style.animation = 'pulse 2s infinite';
        } else {
            badge.style.display = 'none';
        }
    } catch (e) {
        console.error('❌ [BADGE] Erro:', e);
    }
}
// Animação de pulso para o badge
if (!document.getElementById('badge-pulse-style')) {
    const style = document.createElement('style');
    style.id = 'badge-pulse-style';
    style.textContent = `
        @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.15); }
            100% { transform: scale(1); }
        }
    `;
    document.head.appendChild(style);
}

// ========================================================================
// 🗑️ EXCLUIR CASO DE APOIO
// ========================================================================
async function excluirCasoApoio(id) {
    console.log('🗑️ [EXCLUIR] Tentando excluir caso:', id);

    if (!confirm('Tem certeza que deseja excluir este caso? Esta ação não pode ser desfeita.')) {
        return;
    }

    try {
        // Primeiro exclui os comentários
        const { error: errCom } = await supabase
            .from('apoio_comentarios')
            .delete()
            .eq('apoio_id', id);

        if (errCom) {
            console.error('❌ [EXCLUIR] Erro ao excluir comentários:', errCom);
            alert('Erro ao excluir comentários: ' + errCom.message);
            return;
        }

        // Depois exclui o caso
        const { error: errCaso } = await supabase
            .from('apoio_pedagogico')
            .delete()
            .eq('id', id);

        if (errCaso) {
            console.error('❌ [EXCLUIR] Erro ao excluir caso:', errCaso);
            alert('Erro ao excluir caso: ' + errCaso.message);
            return;
        }

        console.log('✅ [EXCLUIR] Caso excluído com sucesso!');
        alert('✅ Caso excluído!');

        // Recarrega a lista
        if (typeof carregarListaApoio === 'function') carregarListaApoio();
        if (typeof carregarColaboracaoApoio === 'function') carregarColaboracaoApoio();
    } catch (e) {
        console.error('❌ [EXCLUIR] Erro inesperado:', e);
        alert('Erro: ' + e.message);
    }
}

// ========================================================================
// 🎯 ITEM 6: PLANO DE RECUPERAÇÃO
// ========================================================================
var casosParaPlano = [];

// Carrega a lista de casos no select da View de Planos
async function carregarCasosParaPlano() {
    console.log('🎯 [PLANO] Carregando casos...');
    var select = document.getElementById('planoSelecionarCaso');
    if (!select) return;

    select.innerHTML = '<option value="">Carregando...</option>';
    var meuId = localStorage.getItem('sb_uid');

    try {
        var r = await supabase
            .from('apoio_pedagogico')
            .select('id, aluno_id, turma_id, ae_defasada, status_global')
            .or('professor_regular_id.eq.' + meuId + ',professor_apoio_id.eq.' + meuId + ',criado_por.eq.' + meuId)
            .neq('status_global', 'concluido')
            .order('created_at', { ascending: false });

        if (r.error) throw r.error;

        casosParaPlano = r.data || [];

        if (casosParaPlano.length === 0) {
            select.innerHTML = '<option value="">Nenhum caso ativo. Crie um aluno em apoio primeiro.</option>';
            return;
        }

        // Busca nomes dos alunos
        var rAlunos = await supabase.from('alunos').select('id, nome_completo');
        var mapaAlunos = {};
        (rAlunos.data || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);

        select.innerHTML = '<option value="">Selecione o caso...</option>' +
            casosParaPlano.map(function (c) {
                var nome = mapaAlunos[c.aluno_id] || 'Aluno #' + c.aluno_id;
                return '<option value="' + c.id + '">' + nome + ' | ' + (c.ae_defasada || 'AE não informada') + '</option>';
            }).join('');
    } catch (e) {
        console.error('❌ [PLANO] Erro:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// Carrega os planos do caso selecionado
async function carregarPlanosDoCaso() {
    var apoioId = document.getElementById('planoSelecionarCaso').value;
    var container = document.getElementById('listaPlanosContainer');
    if (!container) return;

    if (!apoioId) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">👆 Selecione um caso acima para ver os planos.</p>';
        return;
    }

    container.innerHTML = '<p style="text-align:center; color:#666;">⏳ Carregando planos...</p>';

    try {
        var r = await supabase
            .from('apoio_planos')
            .select('*')
            .eq('apoio_id', apoioId)
            .order('created_at', { ascending: false });

        if (r.error) throw r.error;

        var planos = r.data || [];

        if (planos.length === 0) {
            container.innerHTML = '<div style="text-align:center; color:#666; padding:40px; background:#f9fafb; border-radius:8px;">' +
                '📭 Nenhum plano criado para este caso.<br><br>' +
                '<button onclick="abrirModalNovoPlano()" style="padding:10px 20px; background:#4A148C; color:white; border:none; border-radius:6px; cursor:pointer;">➕ Criar Primeiro Plano</button>' +
                '</div>';
            return;
        }

        var statusInfo = {
            'planejamento': { cor: '#3b82f6', label: '📝 Planejamento' },
            'em_execucao': { cor: '#f59e0b', label: '🔄 Em Execução' },
            'avaliando': { cor: '#8b5cf6', label: '🔍 Avaliando' },
            'concluido': { cor: '#10b981', label: '✅ Concluído' }
        };

        container.innerHTML = planos.map(function (p) {
            var info = statusInfo[p.status] || statusInfo['planejamento'];
            return '<div style="background:white; padding:20px; border-radius:8px; margin-bottom:15px; box-shadow:0 2px 4px rgba(0,0,0,0.1); border-left:4px solid ' + info.cor + ';">' +
                '<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px;">' +
                '<div>' +
                '<h4 style="margin:0; color:#4A148C;">' + (p.titulo || 'Sem título') + '</h4>' +
                '<span style="background:' + info.cor + '; color:white; padding:2px 8px; border-radius:10px; font-size:11px; display:inline-block; margin-top:4px;">' + info.label + '</span>' +
                '</div>' +
                '<div style="display:flex; gap:6px;">' +
                '<button onclick="abrirModalAplicarPlano(\'' + p.id + '\')" style="padding:6px 12px; background:#4A148C; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;" title="Aplicar este plano a outros alunos">📋 Aplicar a outros</button>' +
                '<button onclick="editarPlano(\'' + p.id + '\')" style="padding:6px 12px; background:#3b82f6; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">✏️ Editar</button>' +
                '<button onclick="excluirPlano(\'' + p.id + '\')" style="padding:6px 12px; background:#dc3545; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">🗑️</button>' +
                '</div>' +
                '</div>' +
                (p.objetivo ? '<div style="margin-bottom:8px;"><strong>🎯 Objetivo:</strong> ' + p.objetivo + '</div>' : '') +
                (p.estrategias ? '<div style="margin-bottom:8px; white-space:pre-wrap;"><strong>🧠 Estratégias:</strong> ' + p.estrategias + '</div>' : '') +
                (p.cronograma ? '<div style="margin-bottom:8px; white-space:pre-wrap;"><strong>📅 Cronograma:</strong> ' + p.cronograma + '</div>' : '') +
                (p.indicadores ? '<div style="margin-bottom:8px;"><strong>📏 Indicadores:</strong> ' + p.indicadores + '</div>' : '') +
                (p.resultados ? '<div style="background:#d1fae5; padding:10px; border-radius:6px; margin-top:10px;"><strong>🏆 Resultados:</strong> ' + p.resultados + '</div>' : '') +
                '<div style="font-size:12px; color:#999; margin-top:10px;">' +
                (p.data_inicio ? '📆 Início: ' + new Date(p.data_inicio).toLocaleDateString('pt-BR') : '') +
                (p.data_prevista_fim ? ' | 📆 Fim previsto: ' + new Date(p.data_prevista_fim).toLocaleDateString('pt-BR') : '') +
                '</div>' +
                '</div>';
        }).join('');
    } catch (e) {
        console.error('❌ [PLANO] Erro:', e);
        container.innerHTML = '<p style="color:#dc3545;">❌ ' + e.message + '</p>';
    }
}

// Abrir modal de novo plano
function abrirModalNovoPlano() {
    var apoioId = document.getElementById('planoSelecionarCaso').value;

    // Se o select estiver vazio, pega o primeiro caso disponível
    if (!apoioId && casosParaPlano && casosParaPlano.length > 0) {
        apoioId = casosParaPlano[0].id;
        document.getElementById('planoSelecionarCaso').value = apoioId;
        console.log('🎯 [PLANO] Select vazio, usando primeiro caso:', apoioId);
    }

    if (!apoioId) {
        alert('⚠️ Nenhum caso de apoio disponível. Crie um aluno em apoio primeiro!');
        return;
    }

    document.getElementById('planoId').value = '';
    document.getElementById('planoApoioId').value = apoioId;
    document.getElementById('modalPlanoTitulo').textContent = '➕ Novo Plano de Recuperação';
    document.getElementById('planoTitulo').value = '';
    document.getElementById('planoObjetivo').value = '';
    document.getElementById('planoEstrategias').value = '';
    document.getElementById('planoRecursos').value = '';
    document.getElementById('planoCronograma').value = '';
    document.getElementById('planoIndicadores').value = '';
    document.getElementById('planoStatus').value = 'planejamento';
    document.getElementById('planoInicio').value = new Date().toISOString().split('T')[0];
    document.getElementById('planoFim').value = '';
    document.getElementById('planoResultados').value = '';

    document.getElementById('modalPlano').style.display = 'block';
    console.log('✅ [PLANO] Modal aberto!');
}

// Editar plano existente
async function editarPlano(id) {
    var r = await supabase.from('apoio_planos').select('*').eq('id', id).single();
    if (r.error) {
        alert('❌ Erro: ' + r.error.message);
        return;
    }

    var p = r.data;
    document.getElementById('planoId').value = p.id;
    document.getElementById('planoApoioId').value = p.apoio_id;
    document.getElementById('modalPlanoTitulo').textContent = '✏️ Editar Plano';
    document.getElementById('planoTitulo').value = p.titulo || '';
    document.getElementById('planoObjetivo').value = p.objetivo || '';
    document.getElementById('planoEstrategias').value = p.estrategias || '';
    document.getElementById('planoRecursos').value = p.recursos || '';
    document.getElementById('planoCronograma').value = p.cronograma || '';
    document.getElementById('planoIndicadores').value = p.indicadores || '';
    document.getElementById('planoStatus').value = p.status || 'planejamento';
    document.getElementById('planoInicio').value = p.data_inicio || '';
    document.getElementById('planoFim').value = p.data_prevista_fim || '';
    document.getElementById('planoResultados').value = p.resultados || '';

    document.getElementById('modalPlano').style.display = 'block';
}

// Salvar plano
async function salvarPlano() {
    var id = document.getElementById('planoId').value;
    var apoioId = document.getElementById('planoApoioId').value;
    var meuId = localStorage.getItem('sb_uid');

    var dados = {
        apoio_id: apoioId,
        professor_id: meuId,
        titulo: document.getElementById('planoTitulo').value.trim(),
        objetivo: document.getElementById('planoObjetivo').value.trim(),
        estrategias: document.getElementById('planoEstrategias').value.trim(),
        recursos: document.getElementById('planoRecursos').value.trim(),
        cronograma: document.getElementById('planoCronograma').value.trim(),
        indicadores: document.getElementById('planoIndicadores').value.trim(),
        status: document.getElementById('planoStatus').value,
        data_inicio: document.getElementById('planoInicio').value || null,
        data_prevista_fim: document.getElementById('planoFim').value || null,
        resultados: document.getElementById('planoResultados').value.trim()
    };

    if (!dados.titulo) {
        alert('⚠️ Preencha o título do plano!');
        return;
    }

    try {
        var r;
        if (id) {
            r = await supabase.from('apoio_planos').update(dados).eq('id', id);
        } else {
            r = await supabase.from('apoio_planos').insert([dados]);
        }

        if (r.error) throw r.error;

        alert('✅ Plano salvo!');
        fecharModalPlano();
        carregarPlanosDoCaso();
    } catch (e) {
        alert('❌ Erro: ' + e.message);
    }
}

// Excluir plano
async function excluirPlano(id) {
    if (!confirm('Excluir este plano?')) return;

    var r = await supabase.from('apoio_planos').delete().eq('id', id);
    if (r.error) {
        alert('❌ Erro: ' + r.error.message);
        return;
    }

    alert('✅ Plano excluído!');
    carregarPlanosDoCaso();
}

function fecharModalPlano() {
    document.getElementById('modalPlano').style.display = 'none';
}

// ========================================================================
// 📋 APLICAR PLANO A OUTROS ALUNOS (REUTILIZAÇÃO)
// ========================================================================
var planoOriginalId = null;

async function abrirModalAplicarPlano(planoId) {
    console.log('📋 [APLICAR] Abrindo modal para plano:', planoId);
    planoOriginalId = planoId;

    // Busca o plano original
    const { data: plano, error } = await supabase
        .from('apoio_planos')
        .select('*')
        .eq('id', planoId)
        .single();

    if (error || !plano) {
        alert('❌ Erro ao carregar plano: ' + (error?.message || 'não encontrado'));
        return;
    }

    document.getElementById('aplicarPlanoTitulo').textContent = plano.titulo;

    // Busca TODOS os casos de apoio ativos (alunos)
    const meuId = localStorage.getItem('sb_uid');
    const { data: casos } = await supabase
        .from('apoio_pedagogico')
        .select('id, aluno_id, turma_id, ae_defasada, status_global')
        .neq('status_global', 'concluido')
        .order('aluno_id');

    // Busca alunos e turmas para nome
    const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
    const { data: turmas } = await supabase.from('turmas').select('id, nome');
    const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);
    const mapaTurmas = {}; (turmas || []).forEach(t => mapaTurmas[t.id] = t.nome);

    // Busca quais casos JÁ têm um plano com o MESMO título (para avisar)
    const { data: planosExistentes } = await supabase
        .from('apoio_planos')
        .select('apoio_id, titulo')
        .eq('titulo', plano.titulo);
    const jaTemPlano = new Set((planosExistentes || []).map(p => p.apoio_id));

    const container = document.getElementById('listaAlunosAplicar');
    if (!casos || casos.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666;">📭 Nenhum aluno em apoio ativo.</p>';
        document.getElementById('modalAplicarPlano').style.display = 'block';
        return;
    }

    container.innerHTML = casos.map(c => {
        const nome = mapaAlunos[c.aluno_id] || 'Aluno #' + c.aluno_id;
        const turma = mapaTurmas[c.turma_id] || '?';
        const ehOriginal = c.id === plano.apoio_id;
        const temSimilar = jaTemPlano.has(c.id);

        let badge = '';
        if (ehOriginal) badge = '<span style="background:#10b981; color:white; padding:2px 6px; border-radius:4px; font-size:10px;">✅ origem</span>';
        else if (temSimilar) badge = '<span style="background:#f59e0b; color:white; padding:2px 6px; border-radius:4px; font-size:10px;">⚠️ já tem</span>';

        return '<label style="display:flex; align-items:center; gap:10px; padding:10px; border-bottom:1px solid #f0f0f0; cursor:pointer;' + (ehOriginal ? 'background:#f0fdf4; opacity:0.7;' : '') + '">' +
            '<input type="checkbox" class="chk-aluno-aplicar" value="' + c.id + '" ' + (ehOriginal ? 'disabled checked' : '') + ' style="width:18px; height:18px; cursor:pointer;">' +
            '<div style="flex:1;">' +
            '<div style="font-weight:600; color:#333;">' + nome + '</div>' +
            '<div style="font-size:12px; color:#666;">🏫 ' + turma + ' | 🎯 ' + (c.ae_defasada || 'AE não informada') + '</div>' +
            '</div>' +
            badge +
            '</label>';
    }).join('');

    document.getElementById('modalAplicarPlano').style.display = 'block';
}

function selecionarTodosAlunos() {
    document.querySelectorAll('.chk-aluno-aplicar:not(:disabled)').forEach(c => c.checked = true);
}

function desmarcarTodosAlunos() {
    document.querySelectorAll('.chk-aluno-aplicar').forEach(c => c.checked = false);
}

async function confirmarAplicacaoPlano() {
    const selecionados = Array.from(document.querySelectorAll('.chk-aluno-aplicar:checked:not(:disabled)'))
        .map(c => c.value);

    if (selecionados.length === 0) {
        alert('⚠️ Selecione pelo menos um aluno!');
        return;
    }

    if (!confirm('Aplicar este plano para ' + selecionados.length + ' aluno(s)?')) return;

    const meuId = localStorage.getItem('sb_uid');

    // Busca o plano original completo
    const { data: plano } = await supabase
        .from('apoio_planos')
        .select('*')
        .eq('id', planoOriginalId)
        .single();

    if (!plano) {
        alert('❌ Erro ao reler plano original.');
        return;
    }

    // Monta as cópias (sem id, sem created_at, com novo apoio_id)
    const copias = selecionados.map(apoioId => ({
        apoio_id: apoioId,
        professor_id: meuId,
        titulo: plano.titulo,
        objetivo: plano.objetivo,
        estrategias: plano.estrategias,
        recursos: plano.recursos,
        cronograma: plano.cronograma,
        indicadores: plano.indicadores,
        status: 'planejamento',
        data_inicio: new Date().toISOString().split('T')[0],
        data_prevista_fim: plano.data_prevista_fim,
        resultados: ''
    }));

    const { error } = await supabase.from('apoio_planos').insert(copias);

    if (error) {
        alert('❌ Erro ao aplicar: ' + error.message);
        return;
    }

    alert('✅ Plano aplicado para ' + selecionados.length + ' aluno(s) com sucesso!');
    fecharModalAplicarPlano();
    carregarPlanosDoCaso();
}

function fecharModalAplicarPlano() {
    document.getElementById('modalAplicarPlano').style.display = 'none';
    planoOriginalId = null;
}

// ========================================================================
// 📝 CARREGAR PLANO NO MODAL DE COLABORAÇÃO
// ========================================================================
async function carregarPlanoDoCaso(casoId) {
    console.log('📝 [PLANO-COLAB] Carregando plano do caso:', casoId);

    const container = document.getElementById('colabPlanoLista');
    if (!container) return;

    container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">⏳ Carregando...</p>';

    try {
        const { data: planos, error } = await supabase
            .from('apoio_planos')
            .select('*')
            .eq('apoio_id', casoId)
            .order('created_at', { ascending: false })
            .limit(1);

        if (error) {
            console.error('❌ [PLANO-COLAB] Erro Supabase:', error);
            container.innerHTML = '<p style="color:#dc3545; font-size:13px;">⚠️ Erro ao carregar plano.</p>';
            return;
        }

        if (!planos || planos.length === 0) {
            container.innerHTML = '<p style="color:#666; font-size:13px; margin:0;">📭 Nenhum plano criado ainda.</p>';
            return;
        }

        const p = planos[0];
        const statusInfo = {
            'planejamento': { cor: '#3b82f6', label: '📝 Planejamento' },
            'em_execucao': { cor: '#f59e0b', label: '🔄 Em Execução' },
            'avaliando': { cor: '#8b5cf6', label: '🔍 Avaliando' },
            'concluido': { cor: '#10b981', label: '✅ Concluído' }
        };
        const info = statusInfo[p.status] || statusInfo['planejamento'];

        let html = '<div style="padding:12px; background:#f9fafb; border-radius:6px; border-left:3px solid ' + info.cor + ';">';
        html += '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">';
        html += '<strong style="font-size:13px; color:#4A148C;">' + (p.titulo || 'Sem título') + '</strong>';
        html += '<span style="background:' + info.cor + '; color:white; padding:2px 8px; border-radius:10px; font-size:11px;">' + info.label + '</span>';
        html += '</div>';

        if (p.objetivo) {
            html += '<div style="font-size:12px; color:#666; margin-bottom:6px;"><strong>🎯 Objetivo:</strong> ' + p.objetivo + '</div>';
        }
        if (p.estrategias) {
            const estrat = p.estrategias.length > 150 ? p.estrategias.substring(0, 150) + '...' : p.estrategias;
            html += '<div style="font-size:12px; color:#666; margin-bottom:6px; white-space:pre-wrap;"><strong>🧠 Estratégias:</strong> ' + estrat + '</div>';
        }
        if (p.cronograma) {
            const cron = p.cronograma.length > 100 ? p.cronograma.substring(0, 100) + '...' : p.cronograma;
            html += '<div style="font-size:12px; color:#666; margin-bottom:6px; white-space:pre-wrap;"><strong>📅 Cronograma:</strong> ' + cron + '</div>';
        }

        html += '<div style="font-size:11px; color:#999; margin-top:8px;">';
        if (p.data_inicio) {
            html += '📆 Início: ' + new Date(p.data_inicio).toLocaleDateString('pt-BR');
        }
        if (p.data_prevista_fim) {
            html += ' | Fim previsto: ' + new Date(p.data_prevista_fim).toLocaleDateString('pt-BR');
        }
        html += '</div></div>';

        container.innerHTML = html;
        console.log('✅ [PLANO-COLAB] Plano carregado:', p.titulo);
    } catch (e) {
        console.error('❌ [PLANO-COLAB] Erro inesperado:', e);
        container.innerHTML = '<p style="color:#dc3545; font-size:13px;">❌ Erro: ' + e.message + '</p>';
    }
}

// ========================================================================
// 📚 BIBLIOTECA DE ATIVIDADES COMPARTILHADAS
// ========================================================================
var bibliotecaAtividades = [];
var casoAtualBiblioteca = null;

async function abrirBibliotecaAtividades() {
    console.log('📚 [BIBLIOTECA] Abrindo...');
    document.getElementById('modalBiblioteca').style.display = 'block';
    await carregarBiblioteca();
}

async function carregarBiblioteca() {
    console.log('📚 [BIBLIOTECA] Carregando atividades...');
    const container = document.getElementById('bibliaListaAtividades');
    if (!container) return;

    container.innerHTML = '<p style="text-align:center; color:#666;">⏳ Carregando...</p>';

    try {
        const { data: atividades, error } = await supabase
            .from('apoio_biblioteca')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        bibliotecaAtividades = atividades || [];
        renderizarBiblioteca(bibliotecaAtividades);

        console.log('✅ [BIBLIOTECA] ' + bibliotecaAtividades.length + ' atividades carregadas');
    } catch (e) {
        console.error('❌ [BIBLIOTECA] Erro:', e);
        container.innerHTML = '<p style="color:#dc3545;">❌ Erro ao carregar: ' + e.message + '</p>';
    }
}

function renderizarBiblioteca(atividades) {
    const container = document.getElementById('bibliaListaAtividades');
    if (!container) return;

    if (atividades.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhuma atividade encontrada. Clique em "➕ Nova Atividade" para criar a primeira!</p>';
        return;
    }

    const meuId = localStorage.getItem('sb_uid');

    container.innerHTML = atividades.map(a => {
        const ehMinha = a.professor_id === meuId;
        const tipoIcon = {
            'jogo': '🎲', 'exercicios': '📝', 'problemas': '🧩',
            'atividade_manual': '✂️', 'digital': '💻', 'avaliacao': '📊', 'outro': '📦'
        }[a.tipo_atividade] || '📦';
        const visibilidadeIcon = {
            'privado': '🔒',
            'compartilhado': '🤝',
            'publico': '🌍'
        }[a.visibilidade] || '🔒';

        return '<div style="background:white; padding:15px; border-radius:8px; margin-bottom:12px; box-shadow:0 2px 4px rgba(0,0,0,0.1); border-left:4px solid #10b981;">' +
            '<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">' +
            '<div style="flex:1;">' +
            '<h4 style="margin:0; color:#10b981;">' + tipoIcon + ' ' + (a.titulo || 'Sem título') + ' ' + visibilidadeIcon + '</h4>' +
            '<div style="font-size:12px; color:#666; margin-top:4px;">' +
            (a.ano_escolar ? '📚 ' + a.ano_escolar + ' Ano | ' : '') +
            (a.ae_defasada ? '🎯 ' + a.ae_defasada + ' | ' : '') +
            '👤 ' + (ehMinha ? 'Você' : 'Outro professor') +
            '</div>' +
            '</div>' +
            (ehMinha ? '<button onclick="editarAtividadeBiblioteca(\'' + a.id + '\')" style="padding:4px 8px; background:#3b82f6; color:white; border:none; border-radius:4px; cursor:pointer; font-size:11px; margin-right:4px;">✏️ Editar</button>' +
                '<button onclick="excluirAtividadeBiblioteca(\'' + a.id + '\')" style="padding:4px 8px; background:#dc3545; color:white; border:none; border-radius:4px; cursor:pointer; font-size:11px;">🗑️</button>' : '') +
            '</div>' +
            (a.descricao ? '<div style="font-size:13px; color:#333; margin-bottom:8px;">' + a.descricao + '</div>' : '') +
            (a.conteudo ? '<details style="font-size:12px; color:#666;"><summary style="cursor:pointer; font-weight:600; color:#10b981;">Ver conteúdo completo</summary><div style="white-space:pre-wrap; margin-top:8px; padding:8px; background:#f9fafb; border-radius:4px;">' + a.conteudo + '</div></details>' : '') +
            (a.link_arquivo ? '<div style="margin-top:8px;"><a href="' + a.link_arquivo + '" target="_blank" style="color:#3b82f6; text-decoration:none; font-weight:600;">🔗 Abrir arquivo</a></div>' : '') +
            (a.tags ? '<div style="margin-top:8px; font-size:11px; color:#999;">🏷️ ' + a.tags + '</div>' : '') +
            '<div style="display:flex; gap:8px; margin-top:10px; justify-content:flex-end;">' +
            '<button onclick="copiarAtividadeBiblioteca(\'' + a.id + '\')" style="padding:6px 12px; background:#4A148C; color:white; border:none; border-radius:6px; cursor:pointer; font-size:12px;">📋 Usar com meu aluno</button>' +
            '</div>' +
            '</div>';
    }).join('');
}

function filtrarBiblioteca() {
    const busca = document.getElementById('bibliaFiltroBusca').value.toLowerCase();
    const ano = document.getElementById('bibliaFiltroAno').value;

    const filtradas = bibliotecaAtividades.filter(a => {
        const matchBusca = !busca ||
            (a.titulo && a.titulo.toLowerCase().includes(busca)) ||
            (a.ae_defasada && a.ae_defasada.toLowerCase().includes(busca)) ||
            (a.tags && a.tags.toLowerCase().includes(busca));
        const matchAno = !ano || a.ano_escolar === ano;
        return matchBusca && matchAno;
    });

    renderizarBiblioteca(filtradas);
}

function abrirModalNovaAtividadeBiblioteca() {
    // Limpa o ID (modo criação)
    document.getElementById('bibliaAtivId').value = '';

    // Limpa os campos
    document.getElementById('bibliaAtivTitulo').value = '';
    document.getElementById('bibliaAtivDescricao').value = '';
    document.getElementById('bibliaAtivAE').value = '';
    document.getElementById('bibliaAtivAno').value = '';
    document.getElementById('bibliaAtivTipo').value = 'jogo';
    document.getElementById('bibliaAtivConteudo').value = '';
    document.getElementById('bibliaAtivLink').value = '';
    document.getElementById('bibliaAtivTags').value = '';

    // Reseta para "Privado"
    const radioPrivado = document.querySelector('input[name="bibliaVisibilidade"][value="privado"]');
    if (radioPrivado) radioPrivado.checked = true;

    // Reseta o visual do modal
    document.getElementById('tituloModalBiblioteca').textContent = '➕ Nova Atividade para Biblioteca';
    document.getElementById('btnSalvarBiblioteca').textContent = '💾 Publicar na Biblioteca';

    document.getElementById('modalNovaAtividadeBiblioteca').style.display = 'block';
}

async function salvarAtividadeBiblioteca() {
    const meuId = localStorage.getItem('sb_uid');
    const id = document.getElementById('bibliaAtivId').value; // Se tiver ID, é edição!

    const dados = {
        titulo: document.getElementById('bibliaAtivTitulo').value.trim(),
        descricao: document.getElementById('bibliaAtivDescricao').value.trim(),
        ae_defasada: document.getElementById('bibliaAtivAE').value.trim(),
        ano_escolar: document.getElementById('bibliaAtivAno').value,
        tipo_atividade: document.getElementById('bibliaAtivTipo').value,
        conteudo: document.getElementById('bibliaAtivConteudo').value.trim(),
        link_arquivo: document.getElementById('bibliaAtivLink').value.trim(),
        tags: document.getElementById('bibliaAtivTags').value.trim(),
        visibilidade: document.querySelector('input[name="bibliaVisibilidade"]:checked')?.value || 'privado'
    };

    if (!dados.titulo) {
        alert('⚠️ Preencha o título!');
        return;
    }

    try {
        let error;

        if (id) {
            // 🔄 MODO EDIÇÃO: Atualiza o registro existente
            const res = await supabase.from('apoio_biblioteca').update(dados).eq('id', id);
            error = res.error;
        } else {
            // ➕ MODO CRIAÇÃO: Insere um novo registro
            dados.professor_id = meuId;
            dados.uso_count = 0;
            const res = await supabase.from('apoio_biblioteca').insert([dados]);
            error = res.error;
        }

        if (error) throw error;

        alert(id ? '✅ Atividade atualizada com sucesso!' : '✅ Atividade publicada na biblioteca!');
        fecharModalNovaAtividadeBiblioteca();
        await carregarBiblioteca(); // Recarrega a lista

    } catch (e) {
        alert('❌ Erro: ' + e.message);
    }
}

async function copiarAtividadeBiblioteca(atividadeId) {
    const atividade = bibliotecaAtividades.find(a => a.id === atividadeId);
    if (!atividade) {
        alert('❌ Atividade não encontrada.');
        return;
    }

    // Salva como atividade no caso atual (se houver)
    const casoId = casoAtualId; // do modal de colaboração
    if (!casoId) {
        alert('⚠️ Abra um caso de colaboração primeiro para vincular esta atividade.');
        return;
    }

    const meuId = localStorage.getItem('sb_uid');

    const dados = {
        apoio_id: casoId,
        professor_id: meuId,
        ae_defasada: atividade.ae_defasada,
        contexto: 'Atividade da biblioteca: ' + atividade.titulo,
        atividade_texto: atividade.conteudo || atividade.descricao || 'Ver link: ' + atividade.link_arquivo,
        modelo_ia: 'Biblioteca Compartilhada',
        prompt_usado: 'Copiado da biblioteca: ' + atividade.titulo
    };

    try {
        const { error } = await supabase.from('apoio_atividades').insert([dados]);
        if (error) throw error;

        // Incrementa contador de uso
        await supabase.from('apoio_biblioteca').update({ uso_count: (atividade.uso_count || 0) + 1 }).eq('id', atividadeId);

        alert('✅ Atividade adicionada ao caso!');
        fecharBiblioteca();
        // Recarrega o modal de colaboração
        if (casoId) abrirModalColaboracao(casoId);
    } catch (e) {
        alert('❌ Erro: ' + e.message);
    }
}

async function excluirAtividadeBiblioteca(id) {
    if (!confirm('Excluir esta atividade da biblioteca?')) return;

    try {
        const { error } = await supabase.from('apoio_biblioteca').delete().eq('id', id);
        if (error) throw error;

        alert('✅ Atividade excluída!');
        await carregarBiblioteca();
    } catch (e) {
        alert('❌ Erro: ' + e.message);
    }
}

function fecharBiblioteca() {
    document.getElementById('modalBiblioteca').style.display = 'none';
}

function fecharModalNovaAtividadeBiblioteca() {
    document.getElementById('modalNovaAtividadeBiblioteca').style.display = 'none';
}

async function editarAtividadeBiblioteca(id) {
    console.log('✏️ [BIBLIOTECA] Editando atividade:', id);

    // Busca os dados atualizados no banco
    const { data: ativ, error } = await supabase
        .from('apoio_biblioteca')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !ativ) {
        alert('❌ Erro ao buscar atividade.');
        return;
    }

    // Preenche o formulário
    document.getElementById('bibliaAtivId').value = ativ.id;
    document.getElementById('bibliaAtivTitulo').value = ativ.titulo || '';
    document.getElementById('bibliaAtivDescricao').value = ativ.descricao || '';
    document.getElementById('bibliaAtivAE').value = ativ.ae_defasada || '';
    document.getElementById('bibliaAtivAno').value = ativ.ano_escolar || '';
    document.getElementById('bibliaAtivTipo').value = ativ.tipo_atividade || 'outro';
    document.getElementById('bibliaAtivConteudo').value = ativ.conteudo || '';
    document.getElementById('bibliaAtivLink').value = ativ.link_arquivo || '';
    document.getElementById('bibliaAtivTags').value = ativ.tags || '';

    // Marca o radio button de visibilidade correto
    const visibilidade = ativ.visibilidade || 'privado';
    const radio = document.querySelector(`input[name="bibliaVisibilidade"][value="${visibilidade}"]`);
    if (radio) radio.checked = true;

    // Muda o visual do modal para modo "Edição"
    document.getElementById('tituloModalBiblioteca').textContent = '✏️ Editar Atividade da Biblioteca';
    document.getElementById('btnSalvarBiblioteca').textContent = '💾 Salvar Alterações';

    document.getElementById('modalNovaAtividadeBiblioteca').style.display = 'block';
}

// ========================================================================
// 📈 ITEM 10: GRÁFICO DE EVOLUÇÃO DO ALUNO
// ========================================================================
var graficoEvolucaoInstance = null;

async function carregarGraficoEvolucao(alunoId, turmaId) {
    console.log('📈 [EVOLUÇÃO] Iniciando - aluno:', alunoId, 'turma:', turmaId);
    
    // Verifica se Chart.js carregou
    if (typeof Chart === 'undefined') {
        console.error('❌ [EVOLUÇÃO] Chart.js não carregou!');
        return;
    }
    
    const canvas = document.getElementById('graficoEvolucao');
    if (!canvas) {
        console.error('❌ [EVOLUÇÃO] Canvas não encontrado');
        return;
    }
    
    try {
        // ETAPA 1: Buscar avaliações da turma
        console.log('📈 [EVOLUÇÃO] Etapa 1: buscando avaliações...');
        const { data: avaliacoes, error: errAv } = await supabase
            .from('avaliacoes')
            .select('id, nome, bimestre, data_prova')
            .eq('id_turma', turmaId)
            .order('data_prova', { ascending: true });
        
        if (errAv) {
            console.error('❌ [EVOLUÇÃO] Erro avaliações:', errAv);
            return;
        }
        
        console.log('📈 [EVOLUÇÃO] Avaliações encontradas:', avaliacoes?.length || 0);
        
        if (!avaliacoes || avaliacoes.length === 0) {
            canvas.parentElement.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhuma avaliação registrada para esta turma.</p>';
            return;
        }
        
        // ETAPA 2: Buscar resultados do aluno nessas avaliações
        const idsAvaliacoes = avaliacoes.map(a => a.id);
        console.log('📈 [EVOLUÇÃO] Etapa 2: buscando resultados para IDs:', idsAvaliacoes);
        
        const { data: resultados, error: errRes } = await supabase
            .from('resultados')
            .select('*')
            .eq('id_aluno', alunoId)
            .in('id_avaliacao', idsAvaliacoes);
        
        if (errRes) {
            console.error('❌ [EVOLUÇÃO] Erro resultados:', errRes);
            return;
        }
        
        console.log('📈 [EVOLUÇÃO] Resultados encontrados:', resultados?.length || 0);
        
        if (!resultados || resultados.length === 0) {
            canvas.parentElement.innerHTML = '<p style="text-align:center; color:#666; padding:40px;">📭 Nenhuma avaliação registrada para este aluno nesta turma.</p>';
            return;
        }
        
        // ETAPA 3: Montar dados ordenados por data
        const mapaAvaliacoes = {};
        avaliacoes.forEach(a => { mapaAvaliacoes[a.id] = a; });
        
        // Ordena resultados pela data da prova
        resultados.sort((a, b) => {
            const dataA = mapaAvaliacoes[a.id_avaliacao]?.data_prova || '';
            const dataB = mapaAvaliacoes[b.id_avaliacao]?.data_prova || '';
            return new Date(dataA) - new Date(dataB);
        });
        
        const labels = resultados.map(r => {
            const prova = mapaAvaliacoes[r.id_avaliacao];
            const data = prova?.data_prova ? new Date(prova.data_prova).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
            return (prova?.nome || 'Prova') + '\n' + data;
        });
        
        const percentuais = resultados.map(r => r.percentual_acerto ? parseFloat(r.percentual_acerto) : 0);
        const notas = resultados.map(r => r.nota_final ? parseFloat(r.nota_final) : 0);
        
        console.log('📈 [EVOLUÇÃO] Labels:', labels);
        console.log('📈 [EVOLUÇÃO] Percentuais:', percentuais);
        console.log('📈 [EVOLUÇÃO] Notas:', notas);
        
        // Cores dos pontos
        const coresPontos = percentuais.map(p => {
            if (p < 50) return '#dc3545';
            if (p < 70) return '#f59e0b';
            return '#10b981';
        });
        
        // Resumo estatístico
        const notaInicial = notas[0];
        const notaAtual = notas[notas.length - 1];
        const variacao = notaAtual - notaInicial;
        
        let tendencia = '➡️ Estável';
        let corTendencia = '#f59e0b';
        if (notas.length >= 3) {
            const ultimas3 = notas.slice(-3);
            const mediaAnterior = (ultimas3[0] + ultimas3[1]) / 2;
            const ultima = ultimas3[2];
            if (ultima > mediaAnterior + 0.5) {
                tendencia = '📈 Subindo';
                corTendencia = '#10b981';
            } else if (ultima < mediaAnterior - 0.5) {
                tendencia = '📉 Caindo';
                corTendencia = '#dc3545';
            }
        }
        
        // Atualiza os cards
        document.getElementById('evolucaoNotaInicial').textContent = notaInicial.toFixed(1);
        document.getElementById('evolucaoNotaInicial').style.color = notaInicial < 5 ? '#dc3545' : '#10b981';
        
        document.getElementById('evolucaoNotaAtual').textContent = notaAtual.toFixed(1);
        document.getElementById('evolucaoNotaAtual').style.color = notaAtual < 5 ? '#dc3545' : '#10b981';
        
        const elemVar = document.getElementById('evolucaoVariacao');
        elemVar.textContent = (variacao >= 0 ? '+' : '') + variacao.toFixed(1);
        elemVar.style.color = variacao >= 0 ? '#10b981' : '#dc3545';
        
        const elemTend = document.getElementById('evolucaoTendencia');
        elemTend.textContent = tendencia;
        elemTend.style.color = corTendencia;
        
        // Destroi gráfico anterior
        if (graficoEvolucaoInstance) {
            graficoEvolucaoInstance.destroy();
        }
        
        // Cria o gráfico
        const ctx = canvas.getContext('2d');
        graficoEvolucaoInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: '% de Acerto',
                    data: percentuais,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    pointBackgroundColor: coresPontos,
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 8,
                    pointHoverRadius: 10,
                    tension: 0.3,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        padding: 10,
                        callbacks: {
                            label: function(context) {
                                const idx = context.dataIndex;
                                return [
                                    '% Acerto: ' + percentuais[idx].toFixed(0) + '%',
                                    'Nota: ' + notas[idx].toFixed(1) + ' pts'
                                ];
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: v => v + '%',
                            font: { size: 11 }
                        },
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    },
                    x: {
                        ticks: { font: { size: 10 }, maxRotation: 45 },
                        grid: { display: false }
                    }
                }
            }
        });
        
        console.log('✅ [EVOLUÇÃO] Gráfico renderizado!');
    } catch (e) {
        console.error('❌ [EVOLUÇÃO] Erro:', e);
    }
}

// ========================================================================
// 📈 ITEM 11: RELATÓRIOS DE PROGRESSO (PAINEL DO GESTOR)
// ========================================================================
var dadosRelatorio = null;
var graficoRelatorioInstance = null;

async function carregarRelatoriosApoio() {
    console.log('📈 [RELATORIO] Carregando painel do gestor...');
    const meuId = localStorage.getItem('sb_uid');
    if (!meuId) return;

    try {
        // 1. Busca todos os casos do professor (regular OU apoio)
        const { data: casos, error: errCasos } = await supabase
            .from('apoio_pedagogico')
            .select('id, aluno_id, turma_id, status_global, ae_defasada, created_at, data_fechamento, aprovacao_regular, aprovacao_apoio')
            .or(`professor_regular_id.eq.${meuId},professor_apoio_id.eq.${meuId}`);
        if (errCasos) throw errCasos;

        // 2. Busca alunos e turmas (mapas)
        const { data: alunos } = await supabase.from('alunos').select('id, nome_completo');
        const { data: turmas } = await supabase.from('turmas').select('id, nome');
        const mapaAlunos = {}; (alunos || []).forEach(a => mapaAlunos[a.id] = a.nome_completo);
        const mapaTurmas = {}; (turmas || []).forEach(t => mapaTurmas[t.id] = t.nome);

        // 3. Busca TODAS as avaliações e resultados (1 query cada — eficiente)
        const { data: avaliacoes } = await supabase.from('avaliacoes').select('id, id_turma, data_prova, nome');
        const { data: resultados } = await supabase.from('resultados').select('id_aluno, id_avaliacao, nota_final, percentual_acerto');
        const mapaAval = {}; (avaliacoes || []).forEach(a => mapaAval[a.id] = a);

        // Agrupa resultados por aluno
        const resPorAluno = {};
        (resultados || []).forEach(r => {
            if (!resPorAluno[r.id_aluno]) resPorAluno[r.id_aluno] = [];
            resPorAluno[r.id_aluno].push(r);
        });

        // 4. Calcula evolução de cada caso
        const lista = (casos || []).map(c => {
            const res = (resPorAluno[c.aluno_id] || [])
                .filter(r => mapaAval[r.id_avaliacao] && mapaAval[r.id_avaliacao].id_turma === c.turma_id)
                .sort((a, b) => new Date(mapaAval[a.id_avaliacao].data_prova) - new Date(mapaAval[b.id_avaliacao].data_prova));
            const primeira = res.length ? parseFloat(res[0].nota_final || 0) : null;
            const ultima = res.length ? parseFloat(res[res.length - 1].nota_final || 0) : null;
            const evolucao = (primeira !== null && ultima !== null) ? (ultima - primeira) : null;
            return {
                ...c,
                nomeAluno: mapaAlunos[c.aluno_id] || 'Aluno #' + c.aluno_id,
                nomeTurma: mapaTurmas[c.turma_id] || '?',
                primeira, ultima, evolucao, totalProvas: res.length
            };
        });

        dadosRelatorio = lista;

        // 5. Aplica filtros
        const fTurma = document.getElementById('relFiltroTurma').value;
        const fStatus = document.getElementById('relFiltroStatus').value;
        let filtrados = lista.filter(c =>
            (!fTurma || String(c.turma_id) === fTurma) &&
            (!fStatus || c.status_global === fStatus)
        );

        renderizarKPIs(filtrados);
        renderizarGraficoTurma(filtrados);
        renderizarAlertas(lista);
        renderizarRanking(filtrados);

        console.log('✅ [RELATORIO] ' + filtrados.length + ' casos exibidos');
    } catch (e) {
        console.error('❌ [RELATORIO] Erro:', e);
    }
}

function renderizarKPIs(lista) {
    const total = lista.length;
    const abertos = lista.filter(c => c.status_global === 'aberto').length;
    const andamento = lista.filter(c => c.status_global === 'em_andamento').length;
    const concluidos = lista.filter(c => c.status_global === 'concluido').length;
    const comEvolucao = lista.filter(c => c.evolucao !== null);
    const evolucaoMedia = comEvolucao.length
        ? (comEvolucao.reduce((s, c) => s + c.evolucao, 0) / comEvolucao.length) : 0;

    const cards = [
        { label: '👥 Total em Apoio', valor: total, cor: '#667eea' },
        { label: '🔵 Abertos', valor: abertos, cor: '#3b82f6' },
        { label: '🟡 Em andamento', valor: andamento, cor: '#f59e0b' },
        { label: '🟢 Concluídos', valor: concluidos, cor: '#10b981' },
        { label: '📈 Evolução média', valor: (evolucaoMedia >= 0 ? '+' : '') + evolucaoMedia.toFixed(1), cor: evolucaoMedia >= 0 ? '#10b981' : '#dc3545' }
    ];
    document.getElementById('relCardsKPI').innerHTML = cards.map(c =>
        '<div style="background:white; padding:18px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid ' + c.cor + ';">' +
            '<div style="font-size:30px; font-weight:bold; color:' + c.cor + ';">' + c.valor + '</div>' +
            '<div style="font-size:12px; color:#666; margin-top:4px;">' + c.label + '</div>' +
        '</div>'
    ).join('');
}

function renderizarGraficoTurma(lista) {
    const porTurma = {};
    lista.forEach(c => { porTurma[c.nomeTurma] = (porTurma[c.nomeTurma] || 0) + 1; });
    const labels = Object.keys(porTurma);
    const valores = Object.values(porTurma);

    if (graficoRelatorioInstance) graficoRelatorioInstance.destroy();
    const canvas = document.getElementById('graficoRelatorio');
    if (!canvas || typeof Chart === 'undefined') return;

    graficoRelatorioInstance = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Alunos em apoio',
                data: valores,
                backgroundColor: ['rgba(102,126,234,0.8)', 'rgba(74,20,140,0.8)', 'rgba(16,185,129,0.8)', 'rgba(245,158,11,0.8)', 'rgba(220,53,69,0.8)'],
                borderColor: '#fff',
                borderWidth: 2,
                borderRadius: 8,
                barPercentage: 0.6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    callbacks: {
                        label: ctx => ctx.parsed.y + ' aluno(s) em apoio'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, font: { size: 12 } },
                    grid: { color: 'rgba(0,0,0,0.05)' },
                    title: { display: true, text: 'Quantidade de alunos', font: { size: 12 } }
                },
                x: {
                    ticks: { font: { size: 12 } },
                    grid: { display: false },
                    title: { display: true, text: 'Turma', font: { size: 12 } }
                }
            }
        }
    });
}

function renderizarAlertas(lista) {
    const agora = new Date();
    const parados = lista.filter(c => {
        if (c.status_global === 'concluido') return false;
        const dias = Math.floor((agora - new Date(c.created_at)) / 86400000);
        return dias > 30;
    });
    const container = document.getElementById('relAlertas');
    if (parados.length === 0) { container.innerHTML = ''; return; }

    container.innerHTML = '<div style="background:#fef3c7; padding:15px; border-radius:8px; border-left:4px solid #f59e0b;">' +
        '<strong style="color:#92400e;">⚠️ ' + parados.length + ' caso(s) sem movimentação há mais de 30 dias:</strong>' +
        '<div style="margin-top:8px; font-size:13px; color:#92400e;">' +
        parados.map(c => '• ' + c.nomeAluno + ' (' + c.nomeTurma + ')').join('<br>') +
        '</div></div>';
}

function renderizarRanking(lista) {
    const comEvol = lista.filter(c => c.evolucao !== null).sort((a, b) => b.evolucao - a.evolucao);
    const container = document.getElementById('relRanking');
    if (comEvol.length === 0) {
        container.innerHTML = '<p style="color:#666;">📭 Nenhum dado de evolução disponível ainda.</p>';
        return;
    }
    const medalha = ['🥇', '🥈', '🥉'];
    container.innerHTML = '<table style="width:100%; border-collapse:collapse;">' +
        '<thead><tr style="background:#f3f4f6; text-align:left;">' +
        '<th style="padding:10px;">#</th><th style="padding:10px;">Aluno</th><th style="padding:10px;">Turma</th>' +
        '<th style="padding:10px;">Inicial</th><th style="padding:10px;">Atual</th><th style="padding:10px;">Evolução</th></tr></thead><tbody>' +
        comEvol.map((c, i) => {
            const cor = c.evolucao > 0 ? '#10b981' : (c.evolucao < 0 ? '#dc3545' : '#f59e0b');
            return '<tr style="border-bottom:1px solid #eee;">' +
                '<td style="padding:10px;">' + (medalha[i] || (i + 1) + 'º') + '</td>' +
                '<td style="padding:10px; font-weight:600;">' + c.nomeAluno + '</td>' +
                '<td style="padding:10px; color:#666;">' + c.nomeTurma + '</td>' +
                '<td style="padding:10px;">' + c.primeira.toFixed(1) + '</td>' +
                '<td style="padding:10px;">' + c.ultima.toFixed(1) + '</td>' +
                '<td style="padding:10px; font-weight:bold; color:' + cor + ';">' + (c.evolucao >= 0 ? '+' : '') + c.evolucao.toFixed(1) + '</td>' +
            '</tr>';
        }).join('') + '</tbody></table>';
}

// Preenche o filtro de turmas
async function carregarFiltrosRelatorio() {
    const { data: turmas } = await supabase.from('turmas').select('id, nome').order('nome');
    const sel = document.getElementById('relFiltroTurma');
    if (sel) sel.innerHTML = '<option value="">Todas</option>' + (turmas || []).map(t => '<option value="' + t.id + '">' + t.nome + '</option>').join('');
}

function exportarRelatorioPDF() {
    if (!dadosRelatorio || dadosRelatorio.length === 0) {
        alert('⚠️ Nenhum dado para exportar. Carregue o relatório primeiro.');
        return;
    }
    const fTurma = document.getElementById('relFiltroTurma').value;
    const fStatus = document.getElementById('relFiltroStatus').value;
    const mapaTurmas = {};
    dadosRelatorio.forEach(c => mapaTurmas[c.turma_id] = c.nomeTurma);
    const lista = dadosRelatorio.filter(c => (!fTurma || String(c.turma_id) === fTurma) && (!fStatus || c.status_global === fStatus));

    const statusLabel = { 'aberto': '🔵 Aberto', 'em_andamento': '🟡 Em andamento', 'concluido': '🟢 Concluído' };
    const linhas = lista.map((c, i) =>
        '<tr><td>' + (i + 1) + '</td><td>' + c.nomeAluno + '</td><td>' + c.nomeTurma + '</td><td>' + (c.ae_defasada || '-') + '</td><td>' + (statusLabel[c.status_global] || c.status_global) + '</td><td>' + (c.evolucao !== null ? (c.evolucao >= 0 ? '+' : '') + c.evolucao.toFixed(1) : '-') + '</td></tr>'
    ).join('');

    const html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatório Apoio Pedagógico</title>' +
        '<style>body{font-family:Arial,sans-serif;padding:30px;color:#333;}h1{color:#4A148C;border-bottom:3px solid #4A148C;padding-bottom:10px;}' +
        'table{width:100%;border-collapse:collapse;margin-top:20px;}th{background:#4A148C;color:white;padding:10px;text-align:left;font-size:13px;}' +
        'td{padding:8px;border-bottom:1px solid #ddd;font-size:12px;}tr:nth-child(even){background:#f9f9f9;}' +
        '.rodape{margin-top:30px;font-size:11px;color:#999;text-align:center;border-top:1px solid #eee;padding-top:10px;}' +
        '.resumo{background:#f0f4ff;padding:15px;border-radius:8px;margin-top:15px;font-size:13px;}</style></head><body>' +
        '<h1>📈 Relatório de Apoio Pedagógico</h1>' +
        '<div class="resumo"><strong>Gerado em:</strong> ' + new Date().toLocaleString('pt-BR') + '<br>' +
        '<strong>Total de casos:</strong> ' + lista.length + ' | <strong>Concluídos:</strong> ' + lista.filter(c => c.status_global === 'concluido').length + '</div>' +
        '<table><thead><tr><th>#</th><th>Aluno</th><th>Turma</th><th>AE Defasada</th><th>Status</th><th>Evolução</th></tr></thead><tbody>' + linhas + '</tbody></table>' +
        '<div class="rodape">OMR 2.0 — Sistema de Gestão Pedagógica • Relatório de Apoio Pedagógico</div>' +
        '<script>window.onload=function(){window.print();};</script></body></html>';

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
}

// 🌐 Torna as funções de colaboração acessíveis globalmente
window.abrirModalColaboracao = abrirModalColaboracao;
window.fecharModalColaboracao = fecharModalColaboracao;
window.enviarComentarioApoio = enviarComentarioApoio;
window.aprovarFechamento = aprovarFechamento;
window.filtrarColaboracao = filtrarColaboracao;
window.carregarNotasAlunoModal = carregarNotasAlunoModal;
window.salvarAtividadeNoCaso = salvarAtividadeNoCaso;
window.carregarAtividadesDoCaso = carregarAtividadesDoCaso;
window.atualizarBadgeApoio = atualizarBadgeApoio;
window.excluirCasoApoio = excluirCasoApoio;
window.excluirAlunoApoio = excluirAlunoApoio;
window.carregarCasosParaPlano = carregarCasosParaPlano;
window.carregarPlanosDoCaso = carregarPlanosDoCaso;
window.abrirModalNovoPlano = abrirModalNovoPlano;
window.editarPlano = editarPlano;
window.salvarPlano = salvarPlano;
window.excluirPlano = excluirPlano;
window.fecharModalPlano = fecharModalPlano;
window.abrirModalAplicarPlano = abrirModalAplicarPlano;
window.selecionarTodosAlunos = selecionarTodosAlunos;
window.desmarcarTodosAlunos = desmarcarTodosAlunos;
window.confirmarAplicacaoPlano = confirmarAplicacaoPlano;
window.fecharModalAplicarPlano = fecharModalAplicarPlano;
window.carregarPlanoDoCaso = carregarPlanoDoCaso;
window.abrirBibliotecaAtividades = abrirBibliotecaAtividades;
window.carregarBiblioteca = carregarBiblioteca;
window.filtrarBiblioteca = filtrarBiblioteca;
window.abrirModalNovaAtividadeBiblioteca = abrirModalNovaAtividadeBiblioteca;
window.salvarAtividadeBiblioteca = salvarAtividadeBiblioteca;
window.copiarAtividadeBiblioteca = copiarAtividadeBiblioteca;
window.excluirAtividadeBiblioteca = excluirAtividadeBiblioteca;
window.fecharBiblioteca = fecharBiblioteca;
window.fecharModalNovaAtividadeBiblioteca = fecharModalNovaAtividadeBiblioteca;
window.carregarGraficoEvolucao = carregarGraficoEvolucao;
window.carregarRelatoriosApoio = carregarRelatoriosApoio;
window.carregarFiltrosRelatorio = carregarFiltrosRelatorio;
window.exportarRelatorioPDF = exportarRelatorioPDF;

console.log('✅ [COLAB] Funções exportadas para o escopo global!');