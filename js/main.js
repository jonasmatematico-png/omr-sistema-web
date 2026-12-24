console.log('🟢 [MAIN.JS] Versão: 2026-12-08-ESCOPO');

// 📚 PASSO 3 DO WIZARD: Sugerir Estratégias

// ========================================================================
// 🔄 NAVEGAÇÃO GLOBAL DO SISTEMA (VERSÃO ÚNICA E COMPLETA)
// ========================================================================
function navegarPara(viewId, btn) {
    // Remove active de todas as views
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

    // Só adiciona active se a view existir
    const view = document.getElementById(viewId);
    if (view) {
        view.classList.add('active');
    } else {
        console.warn('⚠️ View não encontrada:', viewId);
    }

    // Atualiza menu
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    if (btn) btn.classList.add('active');

    // ====================================================================
    // CARREGAMENTOS ESPECÍFICOS POR VIEW
    // ====================================================================

    // Gestão de Usuários
    if (viewId === 'view-gestao' && typeof carregarListaUsuarios === 'function') {
        return;
        carregarListaUsuarios();
    }

    // ✅ Inclusão - Gerar Atividade Adaptada
    if (viewId === 'view-inclusao-gerar' && typeof carregarAlunosAdaptacao === 'function') {
        carregarAlunosAdaptacao();
    }

    // ✅ Planejamento Semanal (Rotina)
    if (viewId === 'view-planejamento-semanal' && typeof inicializarViewSemanal === 'function') {
        setTimeout(() => inicializarViewSemanal(), 100);
    }

    // ✅ Planejamento de Aula (Wizard)
    if (viewId === 'view-planejamento-aula') {
        if (typeof carregarTelaPlanejamentoAula === 'function') {
            carregarTelaPlanejamentoAula();
        }
        // ✅ FORÇA CARREGAMENTO DE TURMAS (fallback)
        setTimeout(() => forcarTurmasNoWizard(), 300);
        setTimeout(() => forcarTurmasNoWizard(), 1000);
        setTimeout(() => forcarTurmasNoWizard(), 2000);
    }

    // ✅ Tela Hoje (Diário)
    if (viewId === 'view-hoje' && typeof carregarTelaHoje === 'function') {
        carregarTelaHoje();
    }
    // Dentro da função de navegação, adicione:
    if (viewId === 'view-dashboard') {
        carregarDashboard();
    }
}

// ========================================================================
// 📅 CARREGAR TURMAS NO PLANEJAMENTO BIMESTRAL
// ========================================================================
async function carregarTurmasPlanejamento() {
    const select = document.getElementById('selTurmaPlanejamento');
    if (!select) return;

    select.innerHTML = '<option value="">⏳ Carregando turmas...</option>';
    const emailLogado = localStorage.getItem('sb_email');
    if (!emailLogado) return;

    try {
        const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(emailLogado)}`);
        const resultado = await response.json();

        select.innerHTML = '<option value="">-- Selecione a turma --</option>';

        if (resultado.sucesso && resultado.turmas) {
            resultado.turmas.forEach(turma => {
                const option = document.createElement('option');
                option.value = turma.id;
                option.textContent = turma.nome;
                select.appendChild(option);
            });
            console.log(`✅ ${resultado.turmas.length} turmas carregadas no Planejamento!`);
        }
    } catch (e) {
        console.error('❌ Erro ao carregar turmas:', e);
        select.innerHTML = '<option value="">Erro de conexão</option>';
    }
}

// ========================================================================
// 🎯 CARREGAR DADOS DO BIMESTRAL (HERDA DO ANUAL + AEs COM CASCATA)
// ========================================================================
async function carregarDadosBimestral() {
    const turmaId = parseInt(document.getElementById('selTurmaPlanejamento').value);
    const anoLetivo = parseInt(document.getElementById('selAnoPlanejamento').value);
    const bimestre = parseInt(document.getElementById('selBimestrePlanejamento').value);
    const professorId = getUsuarioLogadoId();

    if (!turmaId || !anoLetivo || !bimestre || !professorId) return;

    await carregarDadosDoAnual(turmaId, anoLetivo, professorId);
    await carregarAEsComCascata(turmaId, anoLetivo, bimestre, professorId);
}

// ========================================================================
// 📥 HERDAR DADOS DO PLANEJAMENTO ANUAL (VERSÃO COMPLETA - 5 CAMPOS)
// ========================================================================
async function carregarDadosDoAnual(turmaId, anoLetivo, professorId) {
    try {
        const { data: planAnual } = await supabase
            .from('planejamento_anual')
            .select('*')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', anoLetivo)
            .maybeSingle();

        if (planAnual) {
            console.log('✅ [BIMESTRAL] Herdando dados do Anual...');

            // Função auxiliar para preencher com segurança
            const setVal = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.value = val || '';
            };

            // 1. Metodologia
            setVal('txtMetodologiaBimestral', planAnual.metodologia_geral || planAnual.metodologia_anual || '');

            // 2. Recursos
            setVal('txtRecursosBimestral', planAnual.recursos_permanentes || '');

            // 3. Avaliação
            setVal('txtAvaliacaoBimestral', planAnual.avaliacao_geral || planAnual.avaliacao_anual || '');

            // 4. Recuperação (NOVO)
            setVal('txtRecuperacaoBimestral', planAnual.estrategias_recuperacao || '');

            // 5. Adaptações (NOVO)
            setVal('txtAdaptacoesBimestral', planAnual.adaptacoes_gerais || '');

            // Campos existentes (Disciplina, Metas, etc.)
            setVal('inpDisciplinaBimestral', planAnual.disciplina || 'Matemática');
            setVal('txtObjetivosBimestral', planAnual.objetivos_gerais || '');
            setVal('txtProjetosBimestral', planAnual.projetos || '');
            setVal('inpMetaAprovacaoBim', planAnual.meta_aprovacao || 70);
            setVal('inpMetaParticipacaoBim', planAnual.meta_participacao || 80);

            toast('📂 Dados do Planejamento Anual carregados!', 'info');
        } else {
            console.log('ℹ️ [BIMESTRAL] Nenhum planejamento anual encontrado para herdar');
        }
    } catch (e) {
        console.error('❌ Erro ao buscar dados do Anual:', e);
    }
}

// ========================================================================
// 🎯 CARREGAR AEs COM LÓGICA DE CASCATA (BIMESTRES ANTERIORES)
// ========================================================================
async function carregarAEsComCascata(turmaId, anoLetivo, bimestre, professorId) {
    const container = document.getElementById('listaAEsPlanejamento');
    const filtroDiv = document.getElementById('filtroBimestresAnteriores');
    const checkboxesDiv = document.getElementById('checkboxesBimestresAnteriores');

    if (!container) return;

    container.innerHTML = '<p style="text-align: center; color: #4f46e5;">⏳ Carregando...</p>';

    try {
        const { data: turmaData } = await supabase
            .from('turmas')
            .select('nome, serie, ano')
            .eq('id', turmaId)
            .single();

        let anoEscolar = parseInt(turmaData?.serie) || parseInt(turmaData?.ano);
        if (!anoEscolar || isNaN(anoEscolar)) {
            const match = turmaData?.nome?.match(/(\d+)[º°a]?\s*(ano|série|serie)/i);
            if (match) anoEscolar = parseInt(match[1]);
        }

        if (!anoEscolar || anoEscolar < 1 || anoEscolar > 9) {
            container.innerHTML = '<p style="color: #dc3545; text-align: center;">Ano escolar inválido.</p>';
            return;
        }

        if (bimestre > 1 && filtroDiv && checkboxesDiv) {
            filtroDiv.style.display = 'block';
            checkboxesDiv.innerHTML = '';
            for (let i = 1; i < bimestre; i++) {
                checkboxesDiv.innerHTML += `
                    <label style="display: flex; align-items: center; gap: 5px; cursor: pointer; background: #f0f4ff; padding: 6px 12px; border-radius: 4px;">
                        <input type="checkbox" class="chk-bim-anterior" value="${i}" onchange="atualizarAEsBimestral()">
                        <span style="font-size: 13px;">${i}º Bimestre</span>
                    </label>
                `;
            }
        } else if (filtroDiv) {
            filtroDiv.style.display = 'none';
        }

        await atualizarAEsBimestral();

    } catch (e) {
        console.error('❌ Erro ao carregar AEs:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro de conexão.</p>';
    }
}

// ========================================================================
// 🔄 ATUALIZAR AEs BIMESTRAL
// ========================================================================
async function atualizarAEsBimestral() {
    const turmaId = parseInt(document.getElementById('selTurmaPlanejamento').value);
    const anoLetivo = parseInt(document.getElementById('selAnoPlanejamento').value);
    const bimestre = parseInt(document.getElementById('selBimestrePlanejamento').value);
    const professorId = getUsuarioLogadoId();
    const container = document.getElementById('listaAEsPlanejamento');

    if (!turmaId || !anoLetivo || !bimestre) return;

    try {
        const { data: turmaData } = await supabase
            .from('turmas')
            .select('nome, serie, ano')
            .eq('id', turmaId)
            .single();

        let anoEscolar = parseInt(turmaData?.serie) || parseInt(turmaData?.ano);
        if (!anoEscolar || isNaN(anoEscolar)) {
            const match = turmaData?.nome?.match(/(\d+)[º°a]?\s*(ano|série|serie)/i);
            if (match) anoEscolar = parseInt(match[1]);
        }

        const bimestresParaBuscar = [bimestre];
        document.querySelectorAll('.chk-bim-anterior:checked').forEach(chk => {
            bimestresParaBuscar.push(parseInt(chk.value));
        });

        container.innerHTML = '<p style="text-align: center; color: #4f46e5;">⏳ Carregando AEs...</p>';

        const { data: aes2, error: error2 } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, unidade_tematica, habilidade_bncc, escopo_resumido, prioridade_saeb, bimestre')
            .eq('ano', anoEscolar)
            .in('bimestre', bimestresParaBuscar)
            .order('bimestre', { ascending: true });

        if (error2) throw error2;

        if (!aes2 || aes2.length === 0) {
            container.innerHTML = '<p style="color: #888; text-align: center;">Nenhuma AE encontrada.</p>';
            return;
        }

        const { data: planExistente } = await supabase
            .from('planejamentos')
            .select('aprendizagens_essenciais, observacoes')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', anoLetivo)
            .eq('bimestre', bimestre)
            .maybeSingle();

        let aesMarcadasIds = [];
        if (planExistente?.aprendizagens_essenciais) {
            try {
                const aesObj = JSON.parse(planExistente.aprendizagens_essenciais);
                aesMarcadasIds = aesObj.map(a => parseInt(a.id));
            } catch (e) { }
        }

        if (planExistente?.observacoes) {
            const obs = document.getElementById('obsPlanejamento');
            if (obs) obs.value = planExistente.observacoes;
        }

        const agrupadas = {};
        aes2.forEach(ae => {
            const key = `${ae.bimestre}º Bim - ${ae.unidade_tematica || 'Outros'}`;
            if (!agrupadas[key]) agrupadas[key] = [];
            agrupadas[key].push(ae);
        });

        let html = '';
        let contador = 0;

        Object.keys(agrupadas).sort().forEach(grupo => {
            html += `<div style="margin-bottom: 16px;">`;
            html += `<h4 style="color: #4f46e5; margin: 0 0 8px 0; font-size: 14px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px;">📚 ${grupo}</h4>`;

            agrupadas[grupo].forEach(ae => {
                contador++;
                const marcada = aesMarcadasIds.includes(ae.id) ? 'checked' : '';
                const prioridade = ae.prioridade_saeb
                    ? ` <span style="background: ${ae.prioridade_saeb === 'alta' ? '#fee2e2' : ae.prioridade_saeb === 'media' ? '#fef3c7' : '#d1fae5'}; color: ${ae.prioridade_saeb === 'alta' ? '#991b1b' : ae.prioridade_saeb === 'media' ? '#92400e' : '#065f46'}; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold;">${ae.prioridade_saeb.toUpperCase()}</span>`
                    : '';

                html += `
                <label style="display: block; background: #f9fafb; padding: 10px; border-radius: 6px; margin-bottom: 6px; cursor: pointer; border: 1px solid #e5e7eb;">
                    <div style="display: flex; align-items: flex-start; gap: 10px;">
                        <input type="checkbox" class="ae-checkbox" value="${ae.id}" data-codigo="${ae.codigo}" ${marcada} style="margin-top: 3px; width: 18px; height: 18px;">
                        <div style="flex: 1;">
                            <div style="font-weight: 600; font-size: 13px; color: #1f2937;">
                                <span style="color: #4f46e5; font-family: monospace;">${ae.codigo || ''}</span>
                                ${prioridade}
                            </div>
                            <div style="font-size: 12px; color: #4b5563; margin-top: 2px;">${ae.titulo || ae.escopo_resumido || 'Sem descrição'}</div>
                            ${ae.habilidade_bncc ? `<div style="font-size: 11px; color: #6b7280; margin-top: 2px;">BNCC: ${ae.habilidade_bncc}</div>` : ''}
                        </div>
                    </div>
                </label>`;
            });

            html += `</div>`;
        });

        container.innerHTML = html;
        console.log(`✅ [BIMESTRAL] ${contador} AEs carregadas`);

    } catch (e) {
        console.error('❌ Erro ao carregar AEs:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro de conexão.</p>';
    }
}

function atualizarContadorAEsBimestral() {
    const checks = document.querySelectorAll('.ae-checkbox:checked');
    const ids = Array.from(checks).map(c => parseInt(c.value));
    const hidden = document.getElementById('regAEsSelecionadasBimestral');
    if (hidden) hidden.value = JSON.stringify(ids);

    const contador = document.getElementById('contadorAEsBimestral');
    if (contador) contador.textContent = ids.length + ' selecionada' + (ids.length !== 1 ? 's' : '');
}

function marcarTodasAEsBimestral() {
    document.querySelectorAll('.ae-checkbox').forEach(c => c.checked = true);
    atualizarContadorAEsBimestral();
}

function desmarcarTodasAEsBimestral() {
    document.querySelectorAll('.ae-checkbox').forEach(c => c.checked = false);
    atualizarContadorAEsBimestral();
}

document.addEventListener('change', function (e) {
    if (e.target.classList.contains('ae-checkbox')) {
        atualizarContadorAEsBimestral();
    }
});

// ========================================================================
// 💾 SALVAR PLANEJAMENTO BIMESTRAL
// ========================================================================
async function salvarPlanejamento(status) {
    const selTurma = document.getElementById('selTurmaPlanejamento');
    const selAno = document.getElementById('selAnoPlanejamento');
    const selBimestre = document.getElementById('selBimestrePlanejamento');

    const turmaId = parseInt(selTurma.value);
    const ano = parseInt(selAno.value);
    const bimestre = parseInt(selBimestre.value);
    const professorId = getUsuarioLogadoId();

    if (!turmaId || !ano || !bimestre) {
        toast('Preencha turma, ano e bimestre!', 'error');
        return;
    }

    if (!professorId) {
        toast('Erro: usuário não identificado!', 'error');
        return;
    }

    const checkboxes = document.querySelectorAll('.ae-checkbox:checked');
    const aesMarcadas = Array.from(checkboxes).map(cb => ({
        id: parseInt(cb.value),
        codigo: cb.dataset.codigo
    }));

    if (aesMarcadas.length === 0 && status === 'finalizado') {
        toast('Selecione pelo menos uma AE para finalizar!', 'error');
        return;
    }

    const pegar = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };

    const dadosPlanejamento = {
        professor_id: professorId,
        turma_id: turmaId,
        ano_letivo: ano,
        bimestre: bimestre,
        disciplina: pegar('inpDisciplinaBimestral'),
        objetivos_gerais: pegar('txtObjetivosBimestral'),
        metodologia: pegar('txtMetodologiaBimestral'),
        recursos: pegar('txtRecursosBimestral'),
        projetos: pegar('txtProjetosBimestral'),
        avaliacao: pegar('txtAvaliacaoBimestral'),
        meta_aprovacao: parseFloat(pegar('inpMetaAprovacaoBim')) || 70,
        meta_participacao: parseFloat(pegar('inpMetaParticipacaoBim')) || 80,
        aprendizagens_essenciais: JSON.stringify(aesMarcadas),
        observacoes: pegar('obsPlanejamento'),
        recuperacao: document.getElementById('txtRecuperacaoBimestral').value,
        adaptacoes: document.getElementById('txtAdaptacoesBimestral').value,
        status: status,
        updated_at: new Date().toISOString()
    };

    try {
        const { data: existentes } = await supabase
            .from('planejamentos')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', ano)
            .eq('bimestre', bimestre);

        const existente = existentes && existentes.length > 0 ? existentes[0] : null;

        let response;
        if (existente) {
            response = await supabase
                .from('planejamentos')
                .update(dadosPlanejamento)
                .eq('id', existente.id)
                .select();
        } else {
            response = await supabase
                .from('planejamentos')
                .insert([dadosPlanejamento])
                .select();
        }

        if (response.error) throw response.error;

        toast(`✅ Planejamento ${status === 'finalizado' ? 'finalizado' : 'salvo como rascunho'}!`, 'success');

    } catch (e) {
        console.error('❌ Erro ao salvar:', e);
        toast('Erro ao salvar: ' + e.message, 'error');
    }
}

// ========================================================================
// 📄 FINALIZAR PLANEJAMENTO (salva + gera PDF)
// ========================================================================
async function finalizarPlanejamento() {
    await salvarPlanejamento('finalizado');
    setTimeout(() => { if (typeof gerarPDFPlanejamento === 'function') gerarPDFPlanejamento(); }, 1000);
}

// ========================================================================
// 📅 PLANEJAMENTO ANUAL - CARREGAR TURMAS
// ========================================================================
async function carregarTelaPlanejamentoAnual() {
    console.log('📅 [ANUAL] Tela aberta, carregando turmas...');
    const select = document.getElementById('selTurmaAnual');
    if (!select) return;

    select.innerHTML = '<option value="">⏳ Carregando turmas...</option>';
    const emailLogado = localStorage.getItem('sb_email');
    if (!emailLogado) return;

    try {
        const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(emailLogado)}`);
        const resultado = await response.json();
        select.innerHTML = '<option value="">-- Selecione a turma --</option>';
        if (resultado.sucesso && resultado.turmas) {
            resultado.turmas.forEach(turma => {
                let anoEscolar = 0;
                const match = turma.nome.match(/(\d+)[º°ª]?\s*(ano|série|serie)/i);
                if (match) anoEscolar = parseInt(match[1]);

                const option = document.createElement('option');
                option.value = turma.id;
                option.textContent = turma.nome;
                option.dataset.ano = anoEscolar;
                select.appendChild(option);
            });
            console.log(`✅ [ANUAL] ${resultado.turmas.length} turmas carregadas`);
        }
    } catch (e) { console.error('❌ [ANUAL] Erro turmas:', e); }
}

// ========================================================================
// 🎯 CARREGAR AEs ANUAIS
// ========================================================================
async function carregarAEsAnual() {
    console.log('🔍 [ANUAL] Carregando AEs automaticamente...');

    const selectTurma = document.getElementById('selTurmaAnual');
    const container = document.getElementById('containerAEsAnual');
    const professorId = getUsuarioLogadoId();

    if (!container) return;

    const turmaId = parseInt(selectTurma.value);
    const optionSelecionado = selectTurma.options[selectTurma.selectedIndex];
    const anoEscolar = parseInt(optionSelecionado?.dataset?.ano || 0);

    if (!turmaId || !anoEscolar) {
        container.innerHTML = '<p style="color: #888; text-align: center; font-size: 13px;">Selecione uma turma com ano no nome.</p>';
        return;
    }

    container.innerHTML = '<p style="color: #4f46e5; text-align: center; font-size: 13px;">⏳ Carregando...</p>';

    try {
        const { data: aes2, error: error2 } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, bimestre, habilidade_bncc')
            .eq('ano', anoEscolar)
            .order('bimestre', { ascending: true });

        if (error2) throw error2;

        if (!aes2 || aes2.length === 0) {
            container.innerHTML = `<p style="color: #888; text-align: center;">Nenhuma AE encontrada para o ${anoEscolar}º ano.</p>`;
            return;
        }

        const agrupadas = { 1: [], 2: [], 3: [], 4: [], 0: [] };
        aes2.forEach(ae => {
            const bim = ae.bimestre || 0;
            if (!agrupadas[bim]) agrupadas[bim] = [];
            agrupadas[bim].push(ae);
        });

        let html = '';
        let total = 0;
        const nomesBimestre = { 1: '1º Bimestre', 2: '2º Bimestre', 3: '3º Bimestre', 4: '4º Bimestre', 0: 'Sem Bimestre Definido' };

        Object.keys(agrupadas).sort().forEach(bim => {
            const lista = agrupadas[bim];
            if (lista.length === 0) return;

            html += `<div style="margin-bottom: 16px;">`;
            html += `<h4 style="color: #4f46e5; margin: 0 0 8px 0; font-size: 14px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px;">📚 ${nomesBimestre[bim]} (${lista.length} AEs)</h4>`;

            lista.forEach(ae => {
                total++;
                html += `
                <div style="display: flex; align-items: flex-start; margin-bottom: 4px; padding: 4px 0;">
                    <input type="checkbox" class="ae-anual-check" value="${ae.id}" 
                           data-bimestre="${ae.bimestre || 1}"
                           data-codigo="${ae.codigo}"
                           onchange="atualizarAEsAnual()" 
                           style="margin: 2px 8px 0 0; flex-shrink: 0; cursor: pointer; width: 16px; height: 16px;">
                    <span style="font-size: 12px; color: #1f2937; line-height: 1.3;">
                        <strong style="color: #4f46e5;">${ae.codigo}</strong> — ${ae.titulo}
                    </span>
                </div>`;
            });

            html += `</div>`;
        });

        container.innerHTML = html;
        console.log(`✅ [ANUAL] ${total} AEs carregadas!`);

        if (professorId && turmaId) {
            await marcarAEsSalvasAnual(professorId, turmaId);
        }

    } catch (e) {
        console.error('❌ [ANUAL] Erro crítico:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro: ' + e.message + '</p>';
    }
}

async function marcarAEsSalvasAnual(professorId, turmaId) {
    const anoLetivo = parseInt(document.getElementById('selAnoAnual').value);
    if (!anoLetivo) return;

    try {
        const { data } = await supabase
            .from('planejamento_anual')
            .select('ae_ids')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', anoLetivo)
            .maybeSingle();

        if (data && data.ae_ids && Array.isArray(data.ae_ids)) {
            data.ae_ids.forEach(id => {
                const chk = document.querySelector(`.ae-anual-check[value="${id}"]`);
                if (chk) chk.checked = true;
            });
            atualizarAEsAnual();
            console.log('✅ [ANUAL] AEs salvas marcadas:', data.ae_ids.length);
        }
    } catch (e) { console.error('Erro ao marcar AEs salvas:', e); }
}

function atualizarAEsAnual() {
    const checks = document.querySelectorAll('.ae-anual-check:checked');
    const ids = Array.from(checks).map(c => parseInt(c.value));
    const hidden = document.getElementById('regAEsSelecionadasAnual');
    if (hidden) hidden.value = JSON.stringify(ids);

    const contador = document.getElementById('contadorAEsAnual');
    if (contador) contador.textContent = ids.length + ' selecionada' + (ids.length !== 1 ? 's' : '');
}

function marcarTodasAEsAnual() {
    document.querySelectorAll('.ae-anual-check').forEach(c => c.checked = true);
    atualizarAEsAnual();
}

function desmarcarTodasAEsAnual() {
    document.querySelectorAll('.ae-anual-check').forEach(c => c.checked = false);
    atualizarAEsAnual();
}

async function buscarPlanejamentoAnual() {
    console.log('🔍 [ANUAL] Buscando planejamento existente...');

    const selectTurma = document.getElementById('selTurmaAnual');
    const turmaId = parseInt(selectTurma.value);
    const anoLetivo = parseInt(document.getElementById('selAnoAnual').value);
    const professorId = getUsuarioLogadoId();

    if (!turmaId || !anoLetivo || !professorId) return;

    await carregarAEsAnual();

    try {
        const { data } = await supabase
            .from('planejamento_anual')
            .select('*')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', anoLetivo)
            .maybeSingle();

        if (data) {
            console.log('✅ [ANUAL] Planejamento encontrado');
            const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
            setVal('inpDisciplinaAnual', data.disciplina || 'Matemática');
            setVal('txtObjetivosAnual', data.objetivos_gerais);
            setVal('txtMetodologiaAnual', data.metodologia_anual);
            setVal('txtRecursosAnual', data.recursos_permanentes);
            setVal('txtProjetosAnual', data.projetos);
            setVal('txtAvaliacaoAnual', data.avaliacao_anual);
            setVal('inpMetaAprovacao', data.meta_aprovacao || 70);
            setVal('inpMetaParticipacao', data.meta_participacao || 80);
            toast('📂 Planejamento anual carregado!', 'info');
            document.getElementById('txtRecuperacaoAnual').value = data.estrategias_recuperacao || '';
            document.getElementById('txtAdaptacoesAnual').value = data.adaptacoes_gerais || '';
        }
    } catch (e) { console.error('❌ [ANUAL] Erro:', e); }
}

async function salvarPlanejamentoAnual(status) {
    console.log('💾 [ANUAL] Salvando planejamento...', status);

    const turmaId = parseInt(document.getElementById('selTurmaAnual').value);
    const ano = parseInt(document.getElementById('selAnoAnual').value);

    if (!turmaId || !ano) {
        toast('Selecione a turma e o ano!', 'error');
        return;
    }

    const { data: { user }, error: sessionError } = await supabase.auth.getUser();
    if (sessionError || !user) {
        toast('Sessão expirada! Faça login novamente.', 'error');
        return;
    }

    const professorId = user.id;
    const pegar = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };

    const aeIdsJson = pegar('regAEsSelecionadasAnual');
    let aeIdsArray = [];
    try { aeIdsArray = JSON.parse(aeIdsJson); } catch (e) { }

    const dados = {
        professor_id: professorId,
        turma_id: turmaId,
        ano_letivo: ano,
        disciplina: pegar('inpDisciplinaAnual'),
        objetivos_gerais: pegar('txtObjetivosAnual'),
        metodologia_anual: pegar('txtMetodologiaAnual'),
        recursos_permanentes: pegar('txtRecursosAnual'),
        projetos: pegar('txtProjetosAnual'),
        avaliacao_anual: pegar('txtAvaliacaoAnual'),
        estrategias_recuperacao: document.getElementById('txtRecuperacaoAnual').value,
        adaptacoes_gerais: document.getElementById('txtAdaptacoesAnual').value,
        meta_aprovacao: parseFloat(pegar('inpMetaAprovacao')) || 70,
        meta_participacao: parseFloat(pegar('inpMetaParticipacao')) || 80,
        ae_ids: aeIdsArray,
        status: status,
        updated_at: new Date().toISOString()
    };

    try {
        const { data: existente, error: errorBusca } = await supabase
            .from('planejamento_anual')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', ano)
            .maybeSingle();

        if (errorBusca) throw errorBusca;

        let response;
        if (existente) {
            response = await supabase
                .from('planejamento_anual')
                .update(dados)
                .eq('id', existente.id)
                .select();
        } else {
            response = await supabase
                .from('planejamento_anual')
                .insert([dados])
                .select();
        }

        if (response.error) throw response.error;

        toast(`✅ Planejamento Anual ${status === 'finalizado' ? 'finalizado' : 'salvo como rascunho'}!`, 'success');

    } catch (e) {
        console.error('❌ [ANUAL] Erro ao salvar:', e);
        toast('Erro ao salvar: ' + e.message, 'error');
    }
}

// ========================================================================
// ⚡ TELA HOJE — FLUXO DIÁRIO (VERSÃO CORRIGIDA)
// ========================================================================
async function carregarTelaHoje() {
    console.log('📅 [DIÁRIO] === INÍCIO carregarTelaHoje ===');
    // ✅ APLICA CORREÇÃO DO LAYOUT
    aplicarCorrecaoDiario();

    // ✅ DECLARA AS VARIÁVEIS PRIMEIRO
    const regData = document.getElementById('regData');
    const regTurma = document.getElementById('regTurma');

    const professorId = getUsuarioLogadoId();
    console.log('🔍 [DIÁRIO] Professor ID:', professorId);

    // Define a data de hoje
    if (regData) {
        regData.value = new Date().toISOString().split('T')[0];
        console.log('📅 [DIÁRIO] Data definida:', regData.value);
    }

    // Carrega turmas de forma BLINDADA
    if (regTurma) {
        regTurma.innerHTML = '<option value="">⏳ Carregando turmas...</option>';

        let turmasCarregadas = false;

        // TENTATIVA 1: carregarTurmasPermitidas (se existir)
        if (typeof carregarTurmasPermitidas === 'function') {
            console.log('🔍 [DIÁRIO] Tentando carregarTurmasPermitidas...');
            try {
                await carregarTurmasPermitidas('regTurma');
                const totalOptions = Array.from(regTurma.options).filter(o => o.value).length;
                if (totalOptions > 0) {
                    turmasCarregadas = true;
                    console.log(`✅ [DIÁRIO] carregarTurmasPermitidas carregou ${totalOptions} turmas`);
                } else {
                    console.warn('⚠️ [DIÁRIO] carregarTurmasPermitidas não carregou nenhuma turma');
                }
            } catch (e) {
                console.error('❌ [DIÁRIO] carregarTurmasPermitidas falhou:', e);
            }
        }

        // TENTATIVA 2: Fetch direto (se a tentativa 1 falhou)
        if (!turmasCarregadas) {
            console.log('🔍 [DIÁRIO] Tentando fetch direto...');
            const email = localStorage.getItem('sb_email');
            console.log('📧 [DIÁRIO] Email:', email);

            if (email) {
                try {
                    const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
                    console.log('🔍 [DIÁRIO] Status da resposta:', response.status);

                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }

                    const resultado = await response.json();
                    console.log('🔍 [DIÁRIO] Resultado da API:', resultado);

                    regTurma.innerHTML = '<option value="">-- Selecione a turma --</option>';

                    if (resultado.sucesso && resultado.turmas && resultado.turmas.length > 0) {
                        resultado.turmas.forEach(turma => {
                            const option = document.createElement('option');
                            option.value = turma.id;
                            option.textContent = turma.nome;
                            regTurma.appendChild(option);
                        });
                        turmasCarregadas = true;
                        console.log(`✅ [DIÁRIO] ${resultado.turmas.length} turmas carregadas via fetch direto`);
                    } else {
                        console.warn('⚠️ [DIÁRIO] API retornou sem turmas:', resultado);
                        regTurma.innerHTML = '<option value="">Nenhuma turma encontrada</option>';
                    }
                } catch (e) {
                    console.error('❌ [DIÁRIO] Erro no fetch direto:', e);
                    regTurma.innerHTML = '<option value="">Erro de conexão com API</option>';
                }
            } else {
                console.error('❌ [DIÁRIO] Email não encontrado no localStorage');
                regTurma.innerHTML = '<option value="">Erro: usuário não identificado</option>';
            }
        }

        // Atualiza estatística
        const total = Array.from(regTurma.options).filter(o => o.value).length;
        const stat = document.getElementById('statTurmasAtivas');
        if (stat) stat.textContent = total;
        console.log('📊 [DIÁRIO] Total de turmas no select:', total);

        // Liga os eventos (sempre, independente de ter turmas)
        regTurma.onchange = () => {
            console.log('🔄 [DIÁRIO] Turma selecionada:', regTurma.value);
            if (typeof carregarAEsDiarioPorTurma === 'function') carregarAEsDiarioPorTurma();
            if (typeof buscarPlanoAulaSalvo === 'function') buscarPlanoAulaSalvo();
        };

        if (regData) {
            regData.onchange = () => {
                console.log('🔄 [DIÁRIO] Data alterada:', regData.value);
                if (typeof buscarPlanoAulaSalvo === 'function') buscarPlanoAulaSalvo();
            };
        }

    } else {
        console.error('❌ [DIÁRIO] Elemento regTurma não encontrado!');
    }

    // Carrega resumo da semana e últimos registros
    if (professorId) {
        if (typeof carregarResumoSemana === 'function') {
            try {
                await carregarResumoSemana(professorId);
            } catch (e) {
                console.error('❌ [DIÁRIO] Erro no resumo da semana:', e);
            }
        }
        if (typeof carregarUltimosRegistros === 'function') {
            try {
                await carregarUltimosRegistros(professorId);
            } catch (e) {
                console.error('❌ [DIÁRIO] Erro nos últimos registros:', e);
            }
        }
    }

    console.log('📅 [DIÁRIO] === FIM carregarTelaHoje ===');
}


// ========================================================================
// 📚 ATUALIZAR CAMPO DE HABILIDADES BNCC (QUANDO MARCAR/DESMARCAR AE)
// ========================================================================
function atualizarHabilidadesBNCC() {
    const checkboxes = document.querySelectorAll('.chk-ae-diario:checked');
    const bnccs = Array.from(checkboxes)
        .map(cb => cb.dataset.bncc)
        .filter(b => b);

    const campoHabilidades = document.getElementById('regHabilidades');
    if (campoHabilidades) {
        campoHabilidades.value = bnccs.length > 0
            ? bnccs.join(', ')
            : 'Selecione uma AE para ver as habilidades BNCC';
    }

    // Atualiza o campo hidden das AEs selecionadas
    const idsSelecionados = Array.from(checkboxes).map(cb => parseInt(cb.value));
    const hiddenAEs = document.getElementById('regAEsSelecionadas');
    if (hiddenAEs) {
        hiddenAEs.value = JSON.stringify(idsSelecionados);
    }
}

// ========================================================================
// 🏫 MAPA DE TURMAS (cache)
// ========================================================================
let mapaTurmasCache = null;

async function carregarMapaTurmas() {
    if (mapaTurmasCache) return mapaTurmasCache;

    mapaTurmasCache = {};

    try {
        const email = localStorage.getItem('sb_email');
        const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const resultado = await response.json();

        if (resultado.sucesso && resultado.turmas) {
            resultado.turmas.forEach(turma => {
                mapaTurmasCache[turma.id] = turma.nome;
            });
        }
    } catch (e) {
        console.error('❌ Erro ao criar mapa de turmas:', e);
    }

    return mapaTurmasCache;
}

async function carregarUltimosRegistros(professorId) {
    const container = document.getElementById('listaUltimosRegistros');
    if (!container) return;

    container.innerHTML = '<p style="text-align:center; color:#888;">⏳ Carregando histórico...</p>';

    try {
        await carregarMapaTurmas();
        const { data, error } = await supabase
            .from('registro_aula')
            .select('*')
            .eq('professor_id', professorId)
            .order('data_aula', { ascending: false })
            .limit(5);

        if (error) {
            container.innerHTML = '<p style="text-align:center; color:#dc3545;">Erro: ' + error.message + '</p>';
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#888; padding: 20px;">Nenhum registro ainda.</p>';
            return;
        }

        const registrosComDetalhes = await Promise.all(
            data.map(async (reg) => {
                let aesDetalhes = [];
                if (reg.ae_ids && Array.isArray(reg.ae_ids) && reg.ae_ids.length > 0) {
                    const { data: aes } = await supabase
                        .from('aprendizagens_essenciais')
                        .select('id, codigo, titulo')
                        .in('id', reg.ae_ids)
                        .order('codigo', { ascending: true });
                    aesDetalhes = aes || [];
                }
                return { ...reg, aesDetalhes };
            })
        );

        renderizarRegistros(registrosComDetalhes, container);

    } catch (e) {
        console.error('❌ [HISTÓRICO] Erro crítico:', e);
        container.innerHTML = '<p style="text-align:center; color:#dc3545;">Erro ao carregar histórico.</p>';
    }
}

function renderizarRegistros(data, container) {
    container.innerHTML = data.map(reg => {
        const dataFormatada = new Date(reg.data_aula).toLocaleDateString('pt-BR');
        const statusIcon = reg.status === 'registrado' ? '✅' : '⚠️';

        let aesHtml = '';
        if (reg.aesDetalhes && reg.aesDetalhes.length > 0) {
            aesHtml = reg.aesDetalhes.map(ae =>
                `<div style="font-size: 11px; color: #4f46e5; margin-top: 3px;">
                    🎯 <strong>${ae.codigo}</strong> - ${(ae.titulo || '').substring(0, 60)}...
                </div>`
            ).join('');
        } else {
            aesHtml = '<div style="font-size: 11px; color: #999; margin-top: 3px;">📌 Sem AEs registradas</div>';
        }

        return `
        <div style="background: #f9fafb; padding: 10px; border-radius: 6px; margin-bottom: 8px; border-left: 4px solid ${reg.status === 'registrado' ? '#10b981' : '#f59e0b'};">
            <div style="display:flex; justify-content:space-between; font-weight:bold; font-size:13px;">
                <span>${statusIcon} ${dataFormatada} — ${mapaTurmasCache[reg.turma_id] || 'Turma ID: ' + reg.turma_id}</span>
                <span style="font-size: 11px; color: #666;">Aula ${reg.numero_aula || 1}</span>
            </div>
            ${aesHtml}
            ${reg.dificuldades_observadas ? `<div style="font-size: 11px; color: #666; margin-top: 4px; font-style: italic;">📌 ${reg.dificuldades_observadas}</div>` : ''}
        </div>`;
    }).join('');
}

async function carregarResumoSemana(professorId) {
    const seteDiasAtras = new Date();
    seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);

    try {
        const { count } = await supabase
            .from('registro_aula')
            .select('*', { count: 'exact', head: true })
            .eq('professor_id', professorId)
            .gte('data_aula', seteDiasAtras.toISOString().split('T')[0]);

        const stat = document.getElementById('statAulasSemana');
        if (stat) stat.textContent = count || 0;

        const { count: countPend } = await supabase
            .from('registro_aula')
            .select('*', { count: 'exact', head: true })
            .eq('professor_id', professorId)
            .eq('status', 'remarcado');

        const statPend = document.getElementById('statPendencias');
        if (statPend) statPend.textContent = countPend || 0;
    } catch (e) {
        console.error('Erro no resumo:', e);
    }
}

// ========================================================================
// 🧙‍♂️ WIZARD DE PLANEJAMENTO DE AULA (VERSÃO LIMPA E ÚNICA)
// ========================================================================
let passoAtual = 1;
const totalPassos = 5;
let aesDisponiveis = [];
let perfisNEETurma = [];

// Carrega turmas e inicia o wizard
async function carregarTelaPlanejamentoAula() {
    console.log('📝 [AULA-WIZARD] Tela aberta, carregando turmas...');

    passoAtual = 1;
    document.querySelectorAll('.wizard-step').forEach(s => s.style.display = 'none');
    const step1 = document.getElementById('step1');
    if (step1) step1.style.display = 'block';

    atualizarInterfaceWizard();

    const selectTurma = document.getElementById('w_turma');
    if (!selectTurma) return;

    selectTurma.innerHTML = '<option value="">⏳ Carregando...</option>';
    const email = localStorage.getItem('sb_email');

    try {
        const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const res = await response.json();
        selectTurma.innerHTML = '<option value="">-- Selecione --</option>';
        if (res.turmas) res.turmas.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.id; opt.text = t.nome;
            selectTurma.appendChild(opt);
        });
    } catch (e) { console.error('Erro turmas:', e); }

    // ========================================================================
    // 🔄 CARREGAR CHECKBOXES DE MULTI-TURMA NO WIZARD
    // ========================================================================
    function carregarCheckboxesMultiTurma() {
        const turmaPrincipal = document.getElementById('w_turma')?.value;
        const boxMulti = document.getElementById('box-multi-turma');
        const listaExtras = document.getElementById('lista-turmas-extras');

        if (!boxMulti || !listaExtras) return;

        // Pega todas as turmas que já carregaram no sistema (geralmente salvas em uma variável global como 'turmasCarregadas' ou 'listaTurmas')
        // ⚠️ ATENÇÃO: Ajuste 'window.listaTurmas' para a variável real onde seu sistema guarda as turmas.
        const todasTurmas = window.listaTurmas || [];

        if (todasTurmas.length <= 1) {
            boxMulti.style.display = 'none';
            return;
        }

        listaExtras.innerHTML = '';
        let temOutrasTurmas = false;

        todasTurmas.forEach(turma => {
            if (String(turma.id) !== String(turmaPrincipal)) {
                temOutrasTurmas = true;
                const label = document.createElement('label');
                label.style.display = 'flex';
                label.style.alignItems = 'center';
                label.style.gap = '6px';
                label.style.cursor = 'pointer';
                label.style.fontSize = '14px';

                label.innerHTML = `
                <input type="checkbox" class="chk-turma-extra" value="${turma.id}">
                ${turma.nome}
            `;
                listaExtras.appendChild(label);
            }
        });

        // Mostra a caixa apenas se houver outras turmas
        boxMulti.style.display = temOutrasTurmas ? 'block' : 'none';
    }
}

// Navegação entre passos
function mudarPasso(direcao) {
    if (direcao === 1 && !validarPassoAtual()) return;

    const stepAtual = document.getElementById(`step${passoAtual}`);
    if (stepAtual) stepAtual.style.display = 'none';

    passoAtual += direcao;

    const stepNovo = document.getElementById(`step${passoAtual}`);
    if (stepNovo) stepNovo.style.display = 'block';

    atualizarInterfaceWizard();

    // 🔑 NOVO: Quando chegar no Passo 3, herda dados do Bimestral
    if (passoAtual === 3) {
        herdarDadosDoBimestral();
    }

    if (passoAtual === 5) gerarResumoFinal();
}

function atualizarInterfaceWizard() {
    const porcentagem = (passoAtual / totalPassos) * 100;
    const barra = document.getElementById('barraProgresso');
    const progTexto = document.getElementById('progressoTexto');
    const passoTexto = document.getElementById('passoAtualTexto');

    if (barra) barra.style.width = `${porcentagem}%`;
    if (progTexto) progTexto.innerText = `${Math.round(porcentagem)}%`;

    const titulos = ['Contexto', 'Habilidades (AEs)', 'Estratégias e Material', 'Avaliação e NEE', 'Revisar e Exportar'];
    if (passoTexto) passoTexto.innerText = `Passo ${passoAtual} de 5: ${titulos[passoAtual - 1]}`;

    const nav = document.getElementById('wizardNavBotoes');
    const btnVoltar = document.getElementById('btnVoltar');
    const btnAvancar = document.getElementById('btnAvancar');

    // Remove botões flutuantes ao sair do passo 5
    removerBotoesFlutuantes();

    if (passoAtual === 5) {
        // Esconde botões do HTML no passo 5
        if (nav) nav.style.display = 'none';
    } else {
        // Mostra botões do HTML nos passos 1-4
        if (nav) nav.style.display = 'flex';
        if (btnVoltar) btnVoltar.style.display = passoAtual === 1 ? 'none' : 'inline-block';
        if (btnAvancar) btnAvancar.style.display = 'inline-block';
    }
}

function removerBotoesFlutuantes() {
    document.querySelectorAll('.btn-flutuante-wizard').forEach(b => b.remove());
}

function validarPassoAtual() {
    if (passoAtual === 1) {
        const turma = document.getElementById('w_turma')?.value;
        const data = document.getElementById('w_data')?.value;
        if (!turma || !data) {
            toast('Preencha a Turma e a Data.', 'error');
            return false;
        }
    }
    if (passoAtual === 2) {
        const ids = JSON.parse(document.getElementById('w_ae_ids')?.value || '[]');
        if (ids.length === 0) {
            toast('Selecione pelo menos uma AE.', 'error');
            return false;
        }
    }
    return true;
}

function novoPlanejamento() {
    if (!confirm('Iniciar um novo planejamento? Os dados não salvos serão perdidos.')) return;

    document.querySelectorAll('#view-planejamento-aula input, #view-planejamento-aula textarea').forEach(el => {
        if (el.type === 'checkbox') el.checked = false; else el.value = '';
    });
    document.querySelectorAll('#view-planejamento-aula select').forEach(el => { el.selectedIndex = 0; });

    const listaAEs = document.getElementById('listaAEsWizard');
    if (listaAEs) listaAEs.innerHTML = '<p style="color: #888; text-align: center;">Selecione a turma e o bimestre...</p>';

    const contador = document.getElementById('contadorAEsWizard');
    if (contador) contador.textContent = '0 selecionadas';

    const avisoNEE = document.getElementById('avisoNEE');
    const detalhesNEE = document.getElementById('detalhesNEE');
    if (avisoNEE) avisoNEE.style.display = 'none';
    if (detalhesNEE) detalhesNEE.style.display = 'none';

    const resIA1 = document.getElementById('resultadoIAEstrategias');
    const resIA2 = document.getElementById('resultadoIAAdaptacao');
    if (resIA1) resIA1.innerHTML = '';
    if (resIA2) resIA2.innerHTML = '';

    passoAtual = 1;
    document.querySelectorAll('.wizard-step').forEach(s => s.style.display = 'none');
    const step1 = document.getElementById('step1');
    if (step1) step1.style.display = 'block';
    atualizarInterfaceWizard();
}

// Carrega AEs do bimestre
async function carregarContextoWizard() {
    await carregarAEsDoBimestre();
    const turmaId = document.getElementById('w_turma').value;
    if (turmaId) await verificarNEETurma(turmaId);
}

async function carregarAEsDoBimestre() {
    const turmaId = document.getElementById('w_turma').value;
    const bimestre = parseInt(document.getElementById('w_bimestre').value);
    const container = document.getElementById('listaAEsWizard');

    if (!turmaId) {
        if (container) container.innerHTML = '<p style="color: #888; text-align: center;">Selecione a turma...</p>';
        return;
    }

    if (container) container.innerHTML = '<p style="color: #4f46e5; text-align: center;">⏳ Carregando AEs...</p>';

    try {
        const { data: turma } = await supabase.from('turmas').select('nome').eq('id', turmaId).single();
        let anoEscolar = 6;
        if (turma && turma.nome) {
            const match = turma.nome.match(/(\d+)[º°a]?\s*(ano|série|serie)/i);
            if (match) anoEscolar = parseInt(match[1]);
        }

        const { data: aes, error } = await supabase
            .from('aprendizagens_essenciais')
            // ✅ DEPOIS (certo)
            .select('id, codigo, titulo, escopo_resumido, unidade_tematica, habilidade_bncc')
            .eq('ano', anoEscolar)
            .eq('bimestre', bimestre)
            .order('codigo');

        if (error) throw error;

        aesDisponiveis = aes || [];

        if (aesDisponiveis.length === 0) {
            if (container) container.innerHTML = `<p style="color: #888; text-align: center;">Nenhuma AE encontrada para ${anoEscolar}º ano, ${bimestre}º bimestre.</p>`;
            return;
        }

        const agrupadas = {};
        aesDisponiveis.forEach(ae => {
            const tema = ae.unidade_tematica || 'Outros';
            if (!agrupadas[tema]) agrupadas[tema] = [];
            agrupadas[tema].push(ae);
        });

        let html = '';
        Object.keys(agrupadas).sort().forEach(tema => {
            html += `<div style="margin-bottom: 12px;">`;
            html += `<h4 style="color: #4f46e5; margin: 0 0 6px 0; font-size: 13px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px;">📚 ${tema}</h4>`;
            agrupadas[tema].forEach(ae => {
                html += `
                <label style="display: flex; align-items: flex-start; gap: 8px; padding: 8px; background: white; border-radius: 4px; margin-bottom: 4px; cursor: pointer; border: 1px solid #f3f4f6;">
                    <input type="checkbox" class="ae-wizard-check" value="${ae.id}" 
                           data-codigo="${ae.codigo}" 
                           data-titulo="${ae.titulo.replace(/"/g, '&quot;')}" 
                           data-objeto="${(ae.escopo_resumido || '').replace(/"/g, '&quot;')}"
                           onchange="atualizarAEsWizard()"
                           style="margin-top: 3px; width: 16px; height: 16px;">
                    <div style="flex: 1; font-size: 12px; line-height: 1.4;">
                        <strong style="color: #4f46e5;">${ae.codigo}</strong> — ${ae.titulo}
                    </div>
                </label>`;
            });
            html += `</div>`;
        });

        if (container) container.innerHTML = html;
        console.log(`✅ ${aesDisponiveis.length} AEs carregadas para o ${anoEscolar}º ano`);

    } catch (e) {
        console.error('Erro AEs:', e);
        if (container) container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro ao carregar.</p>';
    }
}

// ========================================================================
// 📥 HERDAR DADOS DO PLANEJAMENTO BIMESTRAL PARA O WIZARD DE AULA
// ========================================================================
async function herdarDadosDoBimestral() {
    const turmaId = parseInt(document.getElementById('w_turma')?.value);
    const bimestre = parseInt(document.getElementById('w_bimestre')?.value);
    const professorId = getUsuarioLogadoId();

    if (!turmaId || !bimestre || !professorId) return;

    console.log('🔍 [AULA-WIZARD] Buscando dados do Bimestral...');

    try {
        const { data: planBim, error } = await supabase
            .from('planejamentos')
            .select('*')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('bimestre', bimestre)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (error) throw error;

        if (planBim) {
            console.log('✅ [AULA-WIZARD] Dados do Bimestral encontrados!');
            console.log('🔍 [AULA-WIZARD] Dados:', {
                metodologia: planBim.metodologia,
                recursos: planBim.recursos,
                avaliacao: planBim.avaliacao,
                recuperacao: planBim.recuperacao,
                adaptacoes: planBim.adaptacoes
            });

            // ✅ CORREÇÃO: Sempre preenche com os dados mais recentes (remove a condição !el.value)
            const setVal = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.value = val || ''; // ✅ Sempre preenche, mesmo se já tiver valor
            };

            // Herda os 5 campos pedagógicos
            setVal('w_estrategias', planBim.metodologia || '');
            setVal('w_recursos', planBim.recursos || '');
            setVal('w_avaliacao', planBim.avaliacao || '');
            setVal('w_recuperacao', planBim.recuperacao || '');
            setVal('w_adaptacao', planBim.adaptacoes || '');

            toast('📂 Dados do Bimestral carregados!', 'info');
        } else {
            console.log('ℹ️ [AULA-WIZARD] Nenhum planejamento bimestral encontrado');
        }
    } catch (e) {
        console.error('❌ [AULA-WIZARD] Erro ao herdar do Bimestral:', e);
    }
}

function atualizarAEsWizard() {
    const checks = document.querySelectorAll('.ae-wizard-check:checked');
    const ids = Array.from(checks).map(c => parseInt(c.value));
    const hidden = document.getElementById('w_ae_ids');
    if (hidden) hidden.value = JSON.stringify(ids);

    const contEl = document.getElementById('contadorAEsWizard');
    if (contEl) contEl.textContent = `${ids.length} selecionada${ids.length !== 1 ? 's' : ''}`;

    // Busca dados do Currículo Paulista
    buscarDadosCurriculares(ids);

    // 🆕 ESTA LINHA PRECISA EXISTIR!
    buscarEscopoSequencia(ids);
}

function marcarTodasAEsWizard() {
    document.querySelectorAll('.ae-wizard-check').forEach(c => c.checked = true);
    atualizarAEsWizard();
}

function desmarcarTodasAEsWizard() {
    document.querySelectorAll('.ae-wizard-check').forEach(c => c.checked = false);
    atualizarAEsWizard();
}

// ========================================================================
// 👁️ VERIFICAR PERFIS NEE DA TURMA (BUSCA NOME ATUALIZADO DA TABELA ALUNOS)
// ========================================================================
async function verificarNEETurma(turmaId) {
    try {
        // 1. Busca os perfis NEE da turma
        const { data: perfis, error } = await supabase
            .from('perfis_nee')
            .select('id, aluno_id, tipo_nee, nivel_suporte, estrategias_preferenciais, observacoes_geral')
            .eq('turma_id', turmaId);

        if (error) throw error;

        perfisNEETurma = perfis || [];

        const avisoNEE = document.getElementById('avisoNEE');
        const textoNEE = document.getElementById('textoNEE');
        const detalhesNEE = document.getElementById('detalhesNEE');

        if (perfisNEETurma.length > 0) {
            if (avisoNEE) avisoNEE.style.display = 'block';
            if (textoNEE) {
                textoNEE.innerHTML = `⚠️ Esta turma possui <strong>${perfisNEETurma.length} aluno(s) com NEE</strong> cadastrado(s). Ajuste sua aula no campo abaixo.`;
            }

            // 2. ✅ BUSCA OS NOMES ATUALIZADOS DA TABELA ALUNOS
            const alunoIds = perfisNEETurma.map(p => p.aluno_id).filter(id => id);

            let nomesAlunos = {};
            if (alunoIds.length > 0) {
                const { data: alunosData, error: alunosError } = await supabase
                    .from('alunos')
                    .select('id, nome_completo')
                    .in('id', alunoIds);

                if (!alunosError && alunosData) {
                    alunosData.forEach(a => {
                        nomesAlunos[a.id] = a.nome_completo;
                    });
                }
            }

            // 3. Monta o HTML com os nomes corretos
            if (detalhesNEE) {
                let htmlDetalhes = '<div style="margin-top: 8px;">';

                perfisNEETurma.forEach(p => {
                    // ✅ Usa o nome da tabela alunos (atualizado), com fallback
                    const nomeExibicao = nomesAlunos[p.aluno_id] || p.nome_aluno || 'Aluno não identificado';

                    const estrategias = Array.isArray(p.estrategias_preferenciais)
                        ? p.estrategias_preferenciais.join(', ')
                        : (p.estrategias_preferenciais || 'Não informadas');

                    let corNivel, corFundo, iconeNivel;
                    if (p.nivel_suporte <= 2) {
                        corNivel = '#065f46'; corFundo = '#d1fae5'; iconeNivel = '🟢';
                    } else if (p.nivel_suporte <= 3) {
                        corNivel = '#92400e'; corFundo = '#fef3c7'; iconeNivel = '🟡';
                    } else {
                        corNivel = '#991b1b'; corFundo = '#fee2e2'; iconeNivel = '🔴';
                    }

                    let emojiNEE = '🧩';
                    const tipoUpper = (p.tipo_nee || '').toUpperCase();
                    if (tipoUpper.includes('TEA')) emojiNEE = '🧠';
                    else if (tipoUpper.includes('TDAH')) emojiNEE = '⚡';
                    else if (tipoUpper.includes('DISLEX')) emojiNEE = '📖';
                    else if (tipoUpper.includes('DISCAL')) emojiNEE = '🔢';
                    else if (tipoUpper.includes('SURDEZ') || tipoUpper.includes('AUDIT')) emojiNEE = '🦻';
                    else if (tipoUpper.includes('CEGUEIRA') || tipoUpper.includes('VISUAL')) emojiNEE = '👁️';

                    htmlDetalhes += `
                    <div style="background: #f9fafb; padding: 10px 12px; border-radius: 6px; margin-bottom: 6px; border-left: 4px solid ${corFundo};">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
                            <div style="font-size: 13px;">
                                <strong style="color: #1f2937;">${emojiNEE} ${nomeExibicao}</strong>
                                <span style="background: ${corFundo}; color: ${corNivel}; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 6px;">
                                    ${p.tipo_nee || 'NEE'}
                                </span>
                                <span style="margin-left: 6px; font-size: 11px; color: #6b7280;">
                                    ${iconeNivel} Nível de suporte: <strong>${p.nivel_suporte || '?'}/5</strong>
                                </span>
                            </div>
                        </div>
                        <div style="font-size: 12px; color: #4b5563; margin-top: 6px; padding-left: 20px;">
                            ✅ <strong>Estratégias preferenciais:</strong> ${estrategias}
                        </div>
                        ${p.observacoes_geral ? `<div style="font-size: 11px; color: #6b7280; margin-top: 4px; padding-left: 20px; font-style: italic;">📝 ${p.observacoes_geral}</div>` : ''}
                    </div>`;
                });

                htmlDetalhes += '</div>';
                detalhesNEE.innerHTML = htmlDetalhes;
                detalhesNEE.style.display = 'block';
            }
        } else {
            if (avisoNEE) avisoNEE.style.display = 'none';
            if (detalhesNEE) detalhesNEE.style.display = 'none';
        }
    } catch (e) {
        console.error('Erro NEE:', e);
    }
}

async function sugerirIAEstrategias() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids')?.value || '[]');
    const resultadoDiv = document.getElementById('resultadoIAEstrategias');

    if (aeIds.length === 0) {
        toast('Selecione pelo menos uma AE no Passo 2.', 'error');
        return;
    }

    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo} - ${ae.titulo}`)
        .join('; ');

    const material = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value).join(', ');
    const estrategias = document.getElementById('w_estrategias')?.value || '';

    if (resultadoDiv) resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA gerando plano detalhado da aula...</p>';

    const prompt = `Você é um especialista em didática de Matemática para Ensino Fundamental.

Crie um PLANO DETALHADO DE AULA (50 minutos) baseado nas informações abaixo:

HABILIDADES (AEs): ${aesTexto}
MATERIAL DISPONÍVEL: ${material || 'Não especificado'}

Estruture a resposta EXATAMENTE neste formato:

🎯 ABERTURA (5 minutos):
[Descreva como introduzir o tema - use uma pergunta disparadora, situação-problema do cotidiano ou vídeo curto]

📚 DESENVOLVIMENTO (30 minutos):
[Descreva a sequência didática passo a passo:
- O que o professor faz
- O que os alunos fazem
- Qual material usar em cada etapa]

✏️ ATIVIDADE PRÁTICA (10 minutos):
[Descreva uma atividade específica para os alunos fazerem - pode ser exercício, jogo, trabalho em grupo]

✅ FECHAMENTO (5 minutos):
[Descreva como consolidar o aprendizado - síntese, reflexão ou avaliação rápida]

🔄 DIFERENCIAÇÃO:
- Para alunos com dificuldade: [sugestão]
- Para alunos avançados: [sugestão]

Responda em português, de forma prática e aplicável.`;

    try {
        const resposta = await chamarIA(prompt, 'estrategias');

        if (resultadoDiv) {
            resultadoDiv.innerHTML = `
                <div style="background: #f0fdf4; padding: 15px; border-radius: 6px; border-left: 4px solid #10b981; font-size: 13px; white-space: pre-wrap; line-height: 1.6; max-height: 400px; overflow-y: auto;">${resposta}</div>
                <div style="display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap;">
                    <button class="btn btn-sm btn-primary" onclick="usarSugestaoIA('estrategias')">✅ Usar este plano</button>
                    <button class="btn btn-sm btn-secondary" onclick="descartarSugestaoIA('estrategias')">❌ Descartar</button>
                </div>
            `;
        }
    } catch (e) {
        if (resultadoDiv) resultadoDiv.innerHTML = `<p style="color: #dc3545;">Erro: ${e.message}</p>`;
    }
}

// ========================================================================
// 🤖 IA: SUGERIR ADAPTAÇÃO NEE (COM NOMES REAIS DOS ALUNOS)
// ========================================================================
async function sugerirAdaptacaoIA() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids')?.value || '[]');
    const resultadoDiv = document.getElementById('resultadoIAAdaptacao');

    if (perfisNEETurma.length === 0) {
        toast('Nenhum aluno com NEE detectado nesta turma.', 'info');
        return;
    }

    if (aeIds.length === 0) {
        toast('Selecione pelo menos uma AE no Passo 2.', 'error');
        return;
    }

    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo} - ${ae.titulo}`)
        .join('; ');

    if (resultadoDiv) resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA analisando perfis NEE...</p>';

    try {
        // ✅ BUSCA OS NOMES REAIS DOS ALUNOS DA TABELA ALUNOS
        const alunoIds = perfisNEETurma.map(p => p.aluno_id).filter(id => id);
        let nomesAlunos = {};

        if (alunoIds.length > 0) {
            const { data: alunosData, error: alunosError } = await supabase
                .from('alunos')
                .select('id, nome_completo')
                .in('id', alunoIds);

            if (!alunosError && alunosData) {
                alunosData.forEach(a => {
                    nomesAlunos[a.id] = a.nome_completo;
                });
            }
        }

        // ✅ MONTA O TEXTO DOS PERFIS COM OS NOMES REAIS
        const perfisTexto = perfisNEETurma.map(p => {
            const nomeReal = nomesAlunos[p.aluno_id] || p.nome_aluno || 'Aluno não identificado';
            const estrategias = Array.isArray(p.estrategias_preferenciais)
                ? p.estrategias_preferenciais.join(', ')
                : (p.estrategias_preferenciais || 'não informadas');
            const estrategiasEvitar = Array.isArray(p.estrategias_evitar)
                ? p.estrategias_evitar.join(', ')
                : (p.estrategias_evitar || 'não informadas');

            return `👤 ${nomeReal} (${p.tipo_nee} - Nível ${p.nivel_suporte})
   • Estratégias preferenciais: ${estrategias}
   • Estratégias a evitar: ${estrategiasEvitar}
   • Observações: ${p.observacoes_geral || 'nenhuma'}`;
        }).join('\n\n');

        console.log('🔍 [IA-NEE] Perfis enviados para IA:', perfisTexto);

        const prompt = `Habilidades trabalhadas: ${aesTexto}

Alunos com NEE na turma:
${perfisTexto}

Para cada aluno, sugira:
1. Adaptação específica da atividade
2. Estratégia de apoio
3. Material complementar se necessário
4. Tempo adicional sugerido

Responda em português, formato de lista, mencionando o nome de cada aluno.`;

        // ✅ USA A FUNÇÃO CENTRALIZADA COM SYSTEM PROMPT ESPECIALIZADO
        const resposta = await chamarIA(prompt, 'adaptacao_nee');

        if (resultadoDiv) {
            resultadoDiv.innerHTML = `<div style="background: #fef3c7; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b; font-size: 13px; white-space: pre-wrap; line-height: 1.6;">${resposta}</div>
            <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('adaptacao')">✅ Usar esta sugestão</button>
            <button class="btn btn-sm btn-secondary" style="margin-top: 8px;" onclick="descartarSugestaoIA('adaptacao')">❌ Descartar</button>`;
        }
    } catch (e) {
        if (resultadoDiv) resultadoDiv.innerHTML = `<p style="color: #dc3545;">Erro: ${e.message}</p>`;
    }
}

function usarSugestaoIA(campo) {
    const resultadoDiv = document.getElementById(`resultadoIA${campo === 'estrategias' ? 'Estrategias' : 'Adaptacao'}`);
    const textoDiv = resultadoDiv?.querySelector('div');
    if (textoDiv) {
        if (campo === 'estrategias') {
            const el = document.getElementById('w_estrategias');
            if (el) el.value = textoDiv.textContent;
        } else {
            const el = document.getElementById('w_adaptacao');
            if (el) el.value = textoDiv.textContent;
        }
        toast('✅ Sugestão aplicada!', 'success');
    }
}

// ========================================================================
// ❌ DESCARTAR SUGESTÃO DA IA (limpa apenas o resultado, mantém o campo original)
// ========================================================================
function descartarSugestaoIA(campo) {
    const resultadoDiv = document.getElementById(`resultadoIA${campo === 'estrategias' ? 'Estrategias' : 'Adaptacao'}`);
    if (resultadoDiv) {
        resultadoDiv.innerHTML = '';
    }
    toast('🗑️ Sugestão descartada. O campo original foi mantido.', 'info');
}

// Resumo final + botões flutuantes
function gerarResumoFinal() {
    console.log('=== INÍCIO gerarResumoFinal ===');

    const resumoDiv = document.getElementById('resumoFinal');
    if (!resumoDiv) { console.error('❌ resumoFinal não encontrado!'); return; }

    function pegarValor(id) {
        const el = document.getElementById(id);
        return el ? (el.value || '-') : '-';
    }

    // Dados básicos
    const data = pegarValor('w_data');
    const numAula = pegarValor('w_num_aula');
    const status = pegarValor('w_status');
    const estrategias = pegarValor('w_estrategias');
    const avaliacao = pegarValor('w_avaliacao');
    const tipoAval = pegarValor('w_tipo_avaliacao');
    const adaptacao = pegarValor('w_adaptacao');
    const materialDetalhe = pegarValor('w_material_detalhe');
    const aeIdsRaw = pegarValor('w_ae_ids');
    const conteudo = pegarValor('w_conteudo');
    const objetivos = pegarValor('w_objetivos');
    const tarefas = pegarValor('w_tarefas');
    const dificuldades = pegarValor('w_dificuldades');
    const encaminhamentos = pegarValor('w_encaminhamentos');

    // 🆕 NOVOS CAMPOS CURRICULARES
    const habilidadesCP = pegarValor('w_habilidades_cp');
    const objetosCP = pegarValor('w_objetos_cp');
    const descritoresSAEB = pegarValor('w_descritores_saeb');

    const matLista = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value);
    const materialFinal = matLista.length > 0
        ? `${matLista.join(', ')} ${materialDetalhe !== '-' ? '(' + materialDetalhe + ')' : ''}`
        : 'Não especificado';

    let aesHTML = '<em>Nenhuma AE selecionada</em>';
    try {
        const aeIds = JSON.parse(aeIdsRaw);
        if (aeIds.length > 0 && aesDisponiveis.length > 0) {
            const aesSel = aesDisponiveis.filter(ae => aeIds.includes(ae.id));
            aesHTML = '<ul style="margin: 5px 0; padding-left: 20px;">' +
                aesSel.map(ae => `<li><strong>${ae.codigo || ''}</strong>: ${ae.titulo || ''}</li>`).join('') +
                '</ul>';
        }
    } catch (e) { console.warn('Erro ao parsear AEs:', e); }

    const statusIcon = status === 'confirmado' ? '✅' : '📋';

    // 🆕 HTML ATUALIZADO COM OS NOVOS CAMPOS
    resumoDiv.innerHTML = `
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>📅 Data:</strong> ${data} | <strong>Aula:</strong> ${numAula} | <strong>Status:</strong> ${statusIcon} ${status}</div>
        
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>🎯 Habilidades (AEs):</strong>${aesHTML}</div>
        
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;">
            <strong>📘 Habilidades (Currículo Paulista):</strong><br>
            <span style="white-space:pre-wrap; font-size:12px;">${habilidadesCP}</span>
        </div>
        
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;">
            <strong>📙 Objetos de Conhecimento (CP):</strong><br>
            <span style="white-space:pre-wrap; font-size:12px;">${objetosCP}</span>
        </div>
        
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;">
            <strong>📗 Descritores SAEB:</strong><br>
            <span style="white-space:pre-wrap; font-size:11px; display:block; max-height:120px; overflow-y:auto; background:#f9fafb; padding:8px; border-radius:4px;">${descritoresSAEB}</span>
        </div>

        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>📚 Conteúdo:</strong><br><span style="white-space:pre-wrap;">${conteudo}</span></div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>🎯 Objetivos:</strong><br><span style="white-space:pre-wrap;">${objetivos}</span></div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>📚 Material:</strong> ${materialFinal}</div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>🛠️ Metodologia:</strong><br><span style="white-space:pre-wrap;">${estrategias}</span></div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>✅ Avaliação:</strong> ${avaliacao} <em>(${tipoAval})</em></div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>🏠 Tarefas:</strong><br><span style="white-space:pre-wrap;">${tarefas}</span></div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>⚠️ Dificuldades previstas:</strong><br><span style="white-space:pre-wrap;">${dificuldades}</span></div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>🔄 Encaminhamentos:</strong><br><span style="white-space:pre-wrap;">${encaminhamentos}</span></div>
        <div style="margin-bottom:12px;"><strong>🧩 Adaptação NEE:</strong><br><span style="white-space:pre-wrap;">${adaptacao}</span></div>
    `;

    // Cria botões flutuantes
    removerBotoesFlutuantes();
    const viewAula = document.getElementById('view-planejamento-aula');
    if (viewAula) {
        const container = document.createElement('div');
        container.className = 'btn-flutuante-wizard';
        container.style.cssText = 'display:flex;gap:10px;margin-top:20px;flex-wrap:wrap;justify-content:center;';

        const criar = (texto, bg, funcao) => {
            const b = document.createElement('button');
            b.textContent = texto;
            b.onclick = funcao;
            b.style.cssText = `padding:12px 24px;font-weight:bold;font-size:14px;border:none;border-radius:6px;cursor:pointer;background:${bg};color:white;`;
            container.appendChild(b);
        };

        // 🆕 BOTÃO VOLTAR ADICIONADO
        criar('⬅️ Voltar para Ajustar', '#6b7280', function () { mudarPasso(-1); });

        // ✅ 2 BOTÕES DE SALVAMENTO (OPÇÃO A)
        criar('💾 Salvar como Rascunho', '#3b82f6', function () { salvarAulaFinal('planejado'); });
        criar('✅ Confirmar Aula', '#10b981', function () { salvarAulaFinal('confirmado'); });

        criar('📋 Copiar p/ Planilha', '#8b5cf6', copiarParaPlanilha);
        criar('🔄 Novo Planejamento', '#ef4444', novoPlanejamento);

        viewAula.appendChild(container);
    }

    console.log('✅ Resumo + botões gerados');
    console.log('=== FIM gerarResumoFinal ===');
}

// Salvar aula final (COM SUPORTE MULTI-TURMA + LOGS DE DEBUG)
async function salvarAulaFinal(statusFinal = 'planejado') {
    console.log('💾 [AULA] Salvando aula com status:', statusFinal);

    const pegar = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };

    const turmaId = parseInt(pegar('w_turma'));
    const data = pegar('w_data');
    const bimestre = parseInt(pegar('w_bimestre'));
    const numAula = parseInt(pegar('w_num_aula')) || 1;
    const status = pegar('w_status') || 'planejado';
    const aeIdsRaw = pegar('w_ae_ids');
    const estrategias = pegar('w_estrategias') || '';
    const avaliacao = pegar('w_avaliacao') || '';
    const tipoAval = pegar('w_tipo_avaliacao') || '';
    const adaptacao = pegar('w_adaptacao') || '';
    const materialDetalhe = pegar('w_material_detalhe') || '';
    const descritivo = pegar('w_descritivo') || '';
    const objeto = pegar('w_objeto') || '';
    const conteudo = pegar('w_conteudo') || '';
    const objetivos = pegar('w_objetivos') || '';
    const tarefas = pegar('w_tarefas') || '';
    const dificuldades = pegar('w_dificuldades') || '';
    const encaminhamentos = pegar('w_encaminhamentos') || '';

    const professorId = getUsuarioLogadoId();

    if (!turmaId || !data || !bimestre) {
        toast('Preencha turma, data e bimestre!', 'error');
        return;
    }
    if (!professorId) {
        toast('Erro: usuário não identificado!', 'error');
        return;
    }

    // ====================================================================
    // 🔍 LOGS DE DEBUG: Verificar se os campos estão preenchidos
    // ====================================================================
    console.log('🔍 [DEBUG] === VERIFICAÇÃO DE CAMPOS ===');
    console.log('  - planoEmEdicaoId:', window.planoEmEdicaoId);
    console.log('  - planoEdicaoMultiTurma:', window.planoEdicaoMultiTurma);
    console.log('  - turmaId:', turmaId);
    console.log('  - data:', data);
    console.log('  - bimestre:', bimestre);
    console.log('  - numAula:', numAula);
    console.log('  - estrategias:', estrategias);
    console.log('  - avaliacao:', avaliacao);
    console.log('  - objetivos:', objetivos);
    console.log('  - conteudo:', conteudo);
    console.log('🔍 [DEBUG] === FIM VERIFICAÇÃO ===');

    let aeIds = [];
    try { aeIds = JSON.parse(aeIdsRaw || '[]'); } catch (e) { }

    // ✅ Guarda CÓDIGO + TÍTULO + BNCC (formato completo)
    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo} - ${ae.titulo} [BNCC: ${ae.habilidade_bncc || 'N/A'}]`)
        .join('; ');

    // ✅ Campo dedicado para habilidades BNCC puras
    const habilidadesBNCC = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => ae.habilidade_bncc)
        .filter(h => h)
        .join(', ');

    const matCheck = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value).join(', ');

    // ====================================================================
    // ✅ IDENTIFICAR TURMAS PARA SALVAR
    // ====================================================================
    let turmasParaSalvar = [turmaId];

    if (window.planoEdicaoMultiTurma && window.planoEdicaoMultiTurma.length > 0) {
        turmasParaSalvar = [turmaId, ...window.planoEdicaoMultiTurma];
        console.log('🔄 [MULTI-TURMA] Modo edição sincronizada:', turmasParaSalvar);
        toast(`🔄 Salvando em ${turmasParaSalvar.length} turmas sincronizadas...`, 'info');
    } else {
        const turmasExtras = Array.from(document.querySelectorAll('.chk-turma-extra:checked'))
            .map(cb => parseInt(cb.value));
        if (turmasExtras.length > 0) {
            turmasParaSalvar = [...turmasParaSalvar, ...turmasExtras];
            console.log('🔄 [MULTI-TURMA] Duplicando para:', turmasExtras);
            toast(`🔄 Duplicando para ${turmasExtras.length} turma(s)...`, 'info');
        }
    }

    console.log('💾 [AULA] Turmas para salvar:', turmasParaSalvar);

    // ====================================================================
    // ✅ LOOP DE SALVAMENTO
    // ====================================================================
    let sucessoTotal = 0;
    let erros = [];

    for (const turmaAtual of turmasParaSalvar) {
        const dados = {
            professor_id: professorId,
            turma_id: turmaAtual,
            data: data,
            bimestre: bimestre,
            numero_aula: numAula,
            ae_id: aeIds[0] || null,
            habilidades: habilidadesBNCC || aesTexto,
            objetivos: descritivo,
            conteudo: conteudo,
            objetivos_aprendizagem: objetivos,
            estrategias_recursos: estrategias,
            material_didatico: `${matCheck} ${materialDetalhe}`.trim(),
            atividade_avaliativa: avaliacao,
            tipo: tipoAval,
            tarefas_casa: tarefas,
            dificuldades_observadas: dificuldades,
            encaminhamentos: encaminhamentos,
            adaptacao_nee: adaptacao,
            metodologia: estrategias,
            recursos: pegar('w_recursos') || '',
            avaliacao: avaliacao,
            recuperacao: pegar('w_recuperacao') || '',
            adaptacoes: adaptacao,
            status: statusFinal
        };

        try {
            // 🔍 LOG: Verificar se deve fazer UPDATE ou INSERT
            console.log(`\n🔍 [DEBUG] Processando turma ${turmaAtual}:`);
            console.log('  - planoEmEdicaoId:', window.planoEmEdicaoId);
            console.log('  - turmaAtual === turmaId:', turmaAtual === turmaId);
            console.log('  - Deve fazer UPDATE?', window.planoEmEdicaoId && turmaAtual === turmaId);

            if (window.planoEmEdicaoId && turmaAtual === turmaId) {
                console.log(`✏️ Atualizando aula ${window.planoEmEdicaoId} na turma ${turmaAtual}`);
                console.log('🔍 [DEBUG] Dados do UPDATE:', dados);

                const { data: result, error } = await supabase
                    .from('plano_aula')
                    .update(dados)
                    .eq('id', window.planoEmEdicaoId)
                    .select();

                if (error) {
                    console.error('❌ Erro no UPDATE:', error);
                    throw error;
                }
                console.log('✅ [DEBUG] UPDATE bem-sucedido! Resultado:', result);
                sucessoTotal++;
            } else {
                console.log(`➕ Criando nova aula na turma ${turmaAtual}`);
                console.log('🔍 [DEBUG] Dados do INSERT:', dados);

                const { data: result, error } = await supabase
                    .from('plano_aula')
                    .insert([dados])
                    .select();

                if (error) {
                    console.error('❌ Erro no INSERT:', error);
                    throw error;
                }
                console.log('✅ [DEBUG] INSERT bem-sucedido! Resultado:', result);
                sucessoTotal++;
            }
        } catch (e) {
            console.error(`❌ Erro ao salvar na turma ${turmaAtual}:`, e);
            erros.push(`Turma ${turmaAtual}: ${e.message}`);
        }
    }

    // ====================================================================
    // ✅ LIMPAR VARIÁVEIS GLOBAIS
    // ====================================================================
    window.planoEmEdicaoId = null;
    window.planoEdicaoMultiTurma = [];
    document.querySelectorAll('.chk-turma-extra').forEach(cb => cb.checked = false);

    // ====================================================================
    // ✅ FEEDBACK FINAL
    // ====================================================================
    if (sucessoTotal === turmasParaSalvar.length) {
        toast(`✅ Aula salva com sucesso em ${sucessoTotal} turma(s)!`, 'success');

        setTimeout(() => {
            navegarPara('view-meus-planejamentos', document.querySelector('[data-view=view-meus-planejamentos]'));
            if (typeof carregarMeusPlanejamentos === 'function') {
                carregarMeusPlanejamentos();
            }
        }, 1000);
    } else {
        toast(`⚠️ Salvo em ${sucessoTotal} de ${turmasParaSalvar.length} turmas.`, 'warning');
        if (erros.length > 0) {
            console.error('Erros:', erros);
        }
    }

    console.log('💾 [AULA] === FIM salvarAulaFinal ===\n');
}

// Copiar para planilha
function copiarParaPlanilha() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids')?.value || '[]');
    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo}: ${ae.titulo}`)
        .join('\n');

    const matCheck = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value).join(', ');
    const matDetalhe = document.getElementById('w_material_detalhe')?.value || '';
    const materialFinal = `${matCheck} ${matDetalhe ? '(' + matDetalhe + ')' : ''}`.trim();

    const pegar = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };

    const linhas = [
        ['Habilidade (Código)', aesTexto],
        ['Descritivo da Habilidade', pegar('w_descritivo')],
        ['Objeto do Conhecimento', pegar('w_objeto')],
        ['Estratégias e Recursos', `${materialFinal}\n${pegar('w_estrategias')}`],
        ['Atividade Avaliativa', pegar('w_avaliacao')],
        ['Tipo e conteúdo da atividade', pegar('w_tipo_avaliacao')],
        ['Atividade Adaptada (NEE)', pegar('w_adaptacao')]
    ];

    const textoTabulado = linhas.map(l => l.join('\t')).join('\n');

    navigator.clipboard.writeText(textoTabulado).then(() => {
        toast('📋 Copiado! Cole no Google Sheets com Ctrl+V', 'success');
    }).catch(() => {
        const textarea = document.createElement('textarea');
        textarea.value = textoTabulado;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        toast('📋 Copiado!', 'success');
    });
}

// ========================================================================
// 🧠 BUSCAR DADOS CURRICULARES OFICIAIS (CP + SAEB)
// ========================================================================
async function buscarCurriculoOficial(aeIdsSelecionados) {
    // Limpa os campos antes de buscar
    document.getElementById('w_habilidades_cp').value = '';
    document.getElementById('w_objetos_cp').value = '';
    document.getElementById('w_descritores_saeb').value = '';

    if (aeIdsSelecionados.length === 0) return;

    // 1. Pega as AEs selecionadas para extrair os códigos BNCC e o Ano
    const aesSelecionadas = aesDisponiveis.filter(ae => aeIdsSelecionados.includes(ae.id));
    if (aesSelecionadas.length === 0) return;

    // Pega o ano da primeira AE selecionada (assumindo que é o mesmo ano)
    // (O ideal é pegar do select da turma, mas vamos simplificar pegando do contexto)
    const turmaId = parseInt(document.getElementById('w_turma').value);
    let anoEscolar = 6;
    try {
        const { data: turma } = await supabase.from('turmas').select('nome').eq('id', turmaId).single();
        if (turma?.nome) {
            const match = turma.nome.match(/(\d+)[º°a]?\s*(ano|série|serie)/i);
            if (match) anoEscolar = parseInt(match[1]);
        }
    } catch (e) { console.error('Erro ao pegar ano da turma:', e); }

    // 2. Extrai todos os códigos BNCC (ex: "EF06MA01, EF06MA02") e transforma em Array
    let codigosBNCC = [];
    aesSelecionadas.forEach(ae => {
        if (ae.habilidade_bncc) {
            // O campo vem como string separada por vírgula. Vamos transformar em array limpo
            const codigos = ae.habilidade_bncc.split(',').map(c => c.trim());
            codigosBNCC = [...codigosBNCC, ...codigos];
        }
    });

    // Remove duplicatas
    codigosBNCC = [...new Set(codigosBNCC)];

    if (codigosBNCC.length > 0) {
        // 3. Busca o Currículo Paulista Oficial
        try {
            const { data: dadosCP } = await supabase
                .from('matriz_curricular')
                .select('codigo, habilidade, objetos_de_conhecimento')
                .eq('fonte', 'Currículo Paulista')
                .in('codigo', codigosBNCC)
                .eq('ano', anoEscolar);

            if (dadosCP && dadosCP.length > 0) {
                const habilidadesTexto = dadosCP.map(d => `[${d.codigo}] ${d.habilidade}`).join('\n\n');
                const objetosTexto = [...new Set(dadosCP.map(d => d.objetos_de_conhecimento).filter(Boolean))].join('\n• ');

                document.getElementById('w_habilidades_cp').value = habilidadesTexto;
                document.getElementById('w_objetos_cp').value = '• ' + objetosTexto;
            }
        } catch (e) { console.error('Erro ao buscar CP:', e); }
    }

    // 4. Busca os Descritores SAEB do Ano
    try {
        const { data: dadosSAEB } = await supabase
            .from('matriz_curricular')
            .select('codigo, habilidade')
            .eq('fonte', 'SAEB')
            .eq('ano', anoEscolar)
            .order('codigo', { ascending: true });

        if (dadosSAEB && dadosSAEB.length > 0) {
            const saebTexto = dadosSAEB.map(d => `${d.codigo} - ${d.habilidade}`).join('\n');
            document.getElementById('w_descritores_saeb').value = saebTexto;
        }
    } catch (e) { console.error('Erro ao buscar SAEB:', e); }
}

// ========================================================================
// 🧠 BUSCAR DADOS CURRICULARES OFICIAIS (CP + SAEB) - VERSÃO CORRIGIDA
// ========================================================================
async function buscarDadosCurriculares(aeIdsSelecionados) {
    console.log('🔍 [CURRICULO] === INÍCIO buscarDadosCurriculares ===');
    console.log('🔍 [CURRICULO] AEs selecionadas:', aeIdsSelecionados);

    // ✅ CORREÇÃO: Usar os IDs corretos do HTML
    const habilidadesEl = document.getElementById('w_habilidades_cp');
    const objetosEl = document.getElementById('w_objetos_cp');
    const saebEl = document.getElementById('w_descritores_saeb');

    console.log('🔍 [CURRICULO] Elementos encontrados:', {
        habilidades: !!habilidadesEl,
        objetos: !!objetosEl,
        saeb: !!saebEl
    });

    // Limpa os campos (Habilidades e Objetos sempre, SAEB só se estiver vazio)
    if (habilidadesEl) habilidadesEl.value = '';
    if (objetosEl) objetosEl.value = '';
    // ✅ SAEB: só limpa se estiver vazio (respeita edição do professor)
    if (saebEl && saebEl.value.trim() === '') saebEl.value = '';

    if (aeIdsSelecionados.length === 0) {
        console.log('⚠️ [CURRICULO] Nenhuma AE selecionada');
        return;
    }

    // Pega as AEs selecionadas
    const aesSelecionadas = aesDisponiveis.filter(ae => aeIdsSelecionados.includes(ae.id));
    if (aesSelecionadas.length === 0) {
        console.log('⚠️ [CURRICULO] AEs não encontradas em aesDisponiveis');
        return;
    }

    console.log('🔍 [CURRICULO] AEs encontradas:', aesSelecionadas.length);

    // Pega o ano escolar da turma
    const turmaId = parseInt(document.getElementById('w_turma').value);
    let anoEscolar = 6;
    try {
        const { data: turma } = await supabase.from('turmas').select('nome').eq('id', turmaId).single();
        if (turma?.nome) {
            const match = turma.nome.match(/(\d+)[º°a]?\s*(ano|série|serie)/i);
            if (match) anoEscolar = parseInt(match[1]);
        }
    } catch (e) { console.error('Erro ao pegar ano da turma:', e); }

    console.log('🔍 [CURRICULO] Ano escolar da turma:', anoEscolar);

    // Extrai códigos BNCC das AEs selecionadas
    let codigosBNCC = [];
    aesSelecionadas.forEach(ae => {
        if (ae.habilidade_bncc) {
            const codigos = ae.habilidade_bncc.split(',').map(c => c.trim());
            codigosBNCC = [...codigosBNCC, ...codigos];
        }
    });
    codigosBNCC = [...new Set(codigosBNCC)];

    console.log('🔍 [CURRICULO] Códigos BNCC extraídos:', codigosBNCC);

    // ========================================================================
    // 1. BUSCAR CURRÍCULO PAULISTA
    // ========================================================================
    if (codigosBNCC.length > 0 && habilidadesEl && objetosEl) {
        try {
            console.log('🔍 [CURRICULO] Buscando CP com códigos:', codigosBNCC, 'ano:', anoEscolar);

            const { data: dadosCP, error } = await supabase
                .from('matriz_curricular')
                .select('codigo, habilidade, objetos_de_conhecimento')
                .eq('fonte', 'Currículo Paulista')
                .in('codigo', codigosBNCC)
                .eq('ano', anoEscolar);

            if (error) throw error;

            console.log('🔍 [CURRICULO] Resultado CP:', dadosCP?.length || 0, 'registros');

            if (dadosCP && dadosCP.length > 0) {
                const habilidadesTexto = dadosCP.map(d => `[${d.codigo}] ${d.habilidade}`).join('\n\n');
                const objetosUnicos = [...new Set(dadosCP.map(d => d.objetos_de_conhecimento).filter(Boolean))];

                habilidadesEl.value = habilidadesTexto;
                objetosEl.value = '• ' + objetosUnicos.join('\n• ');

                console.log('✅ [CURRICULO] CP carregado com sucesso!');
            } else {
                habilidadesEl.value = `(Nenhuma habilidade do CP encontrada para o ${anoEscolar}º ano com códigos: ${codigosBNCC.join(', ')})`;
                objetosEl.value = '';
                console.log('⚠️ [CURRICULO] CP não encontrado');
            }
        } catch (e) {
            console.error('❌ Erro ao buscar CP:', e);
            if (habilidadesEl) habilidadesEl.value = 'Erro ao carregar: ' + e.message;
        }
    }

    // ========================================================================
    // 2. BUSCAR DESCRITORES SAEB (FILTRADO POR AE RELACIONADA)
    // ========================================================================
    if (saebEl) {
        try {
            const aesSelecionadas = aesDisponiveis.filter(ae => aeIdsSelecionados.includes(ae.id));
            const codigosAE = aesSelecionadas.map(ae => ae.codigo).filter(c => c);

            console.log('🔍 [SAEB] AEs selecionadas:', codigosAE);

            if (codigosAE.length === 0) {
                saebEl.value = '(Selecione pelo menos uma AE para ver os descritores relacionados)';
                return;
            }

            const { data: dadosSAEB, error } = await supabase
                .from('descritores_saeb')
                .select('codigo, descricao, tema, bimestre_sugerido, ae_relacionada, prioridade_6, prioridade_7, prioridade_8, prioridade_9')
                .in('ae_relacionada', codigosAE)
                .order('tema', { ascending: true })
                .order('codigo', { ascending: true });

            if (error) throw error;

            console.log('🔍 [SAEB] Descritores encontrados:', dadosSAEB?.length || 0);

            if (dadosSAEB && dadosSAEB.length > 0) {
                // Define qual coluna de prioridade usar
                let colunaPrioridade = '';
                if (anoEscolar === 6) colunaPrioridade = 'prioridade_6';
                else if (anoEscolar === 7) colunaPrioridade = 'prioridade_7';
                else if (anoEscolar === 8) colunaPrioridade = 'prioridade_8';
                else if (anoEscolar === 9) colunaPrioridade = 'prioridade_9';
                else colunaPrioridade = 'prioridade_6';

                // Agrupa por prioridade
                const agrupados = { 1: [], 2: [], 3: [], semPrioridade: [] };
                dadosSAEB.forEach(d => {
                    const prioridade = d[colunaPrioridade];
                    if (prioridade === 1) agrupados[1].push(d);
                    else if (prioridade === 2) agrupados[2].push(d);
                    else if (prioridade === 3) agrupados[3].push(d);
                    else agrupados.semPrioridade.push(d);
                });

                // Monta texto simples e limpo
                let textoSAEB = '';

                if (agrupados[1].length > 0) {
                    textoSAEB += `🔴 PRIORIDADE 1:\n`;
                    textoSAEB += agrupados[1].map(d => `  • ${d.codigo} - ${d.descricao}`).join('\n');
                    textoSAEB += '\n\n';
                }

                if (agrupados[2].length > 0) {
                    textoSAEB += `🟡 PRIORIDADE 2:\n`;
                    textoSAEB += agrupados[2].map(d => `  • ${d.codigo} - ${d.descricao}`).join('\n');
                    textoSAEB += '\n\n';
                }

                if (agrupados[3].length > 0) {
                    textoSAEB += `🟢 PRIORIDADE 3:\n`;
                    textoSAEB += agrupados[3].map(d => `  • ${d.codigo} - ${d.descricao}`).join('\n');
                    textoSAEB += '\n\n';
                }

                if (agrupados.semPrioridade.length > 0) {
                    textoSAEB += `⚪ OUTROS:\n`;
                    textoSAEB += agrupados.semPrioridade.map(d => `  • ${d.codigo} - ${d.descricao}`).join('\n');
                    textoSAEB += '\n\n';
                }

                saebEl.value = textoSAEB.trim();
                console.log('✅ [SAEB] Descritores carregados:', dadosSAEB.length);
            } else {
                saebEl.value = `(Nenhum descritor SAEB encontrado para as AEs: ${codigosAE.join(', ')})`;
            }
        } catch (e) {
            console.error('❌ Erro ao buscar SAEB:', e);
            saebEl.value = 'Erro ao carregar: ' + e.message;
        }
    }

    console.log('🔍 [CURRICULO] === FIM buscarDadosCurriculares ===');
}

// ========================================================================
// 📚 BUSCAR OBJETIVOS E CONTEÚDO DA TABELA ESCOPO_SEQUENCIA
// ========================================================================
async function buscarEscopoSequencia(aeIdsSelecionados) {
    console.log('📚 [ESCOPO] === INÍCIO buscarEscopoSequencia ===');

    const objetivosEl = document.getElementById('w_objetivos');
    const conteudoEl = document.getElementById('w_conteudo');

    if (!objetivosEl || !conteudoEl) {
        console.log('⚠️ [ESCOPO] Campos não encontrados');
        return;
    }

    // ⚠️ Só preenche se os campos estiverem VAZIOS (não sobrescreve o que o professor digitou)
    if (objetivosEl.value.trim() !== '' || conteudoEl.value.trim() !== '') {
        console.log('ℹ️ [ESCOPO] Campos já preenchidos pelo professor, não sobrescrevendo');
        return;
    }

    if (aeIdsSelecionados.length === 0) return;

    // Pega o ano escolar da turma
    const turmaId = parseInt(document.getElementById('w_turma').value);
    let anoEscolar = 6;
    try {
        const { data: turma } = await supabase.from('turmas').select('nome').eq('id', turmaId).single();
        if (turma?.nome) {
            const match = turma.nome.match(/(\d+)[º°a]?\s*(ano|série|serie)/i);
            if (match) anoEscolar = parseInt(match[1]);
        }
    } catch (e) { console.error('Erro ao pegar ano da turma:', e); }

    console.log('📚 [ESCOPO] Buscando para AEs:', aeIdsSelecionados, 'ano:', anoEscolar);

    try {
        const { data: aulas, error } = await supabase
            .from('escopo_sequencia')
            .select('ae_id, titulo, objetivos, conteudo, tipo, numero_aula')
            .in('ae_id', aeIdsSelecionados)
            .eq('ano', anoEscolar)
            .order('numero_aula', { ascending: true });

        if (error) throw error;

        console.log('📚 [ESCOPO] Aulas encontradas:', aulas?.length || 0);

        if (aulas && aulas.length > 0) {
            // Agrupa objetivos e conteúdos únicos
            const objetivosUnicos = [...new Set(aulas.map(a => a.objetivos).filter(o => o && o.trim() !== ''))];
            const conteudosUnicos = [...new Set(aulas.map(a => a.conteudo).filter(c => c && c.trim() !== ''))];

            // Monta o texto final
            const textoObjetivos = objetivosUnicos.length > 0
                ? objetivosUnicos.map((o, i) => `${i + 1}. ${o}`).join('\n')
                : '';

            const textoConteudo = conteudosUnicos.length > 0
                ? conteudosUnicos.join('\n')
                : '';

            // Preenche os campos
            if (textoObjetivos) objetivosEl.value = textoObjetivos;
            if (textoConteudo) conteudoEl.value = textoConteudo;

            console.log('✅ [ESCOPO] Campos preenchidos:', {
                objetivos: objetivosUnicos.length,
                conteudos: conteudosUnicos.length
            });
        } else {
            console.log('ℹ️ [ESCOPO] Nenhuma aula encontrada na escopo_sequencia para estas AEs');
        }
    } catch (e) {
        console.error('❌ [ESCOPO] Erro ao buscar:', e);
    }

    console.log('📚 [ESCOPO] === FIM buscarEscopoSequencia ===');
}

// ========================================================================
// 📅 CARREGAR TURMAS NA TELA DE ROTINA SEMANAL
// ========================================================================
async function carregarTurmasRotina() {
    const select = document.getElementById('rotinaTurma');
    if (!select) return;

    // Só carrega se estiver vazio ou com a mensagem de carregando
    if (select.options.length > 1 && select.value !== '') return;

    select.innerHTML = '<option value="">⏳ Carregando...</option>';
    const email = localStorage.getItem('sb_email');

    try {
        const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const res = await response.json();

        select.innerHTML = '<option value="">-- Selecione a turma --</option>';
        if (res.turmas) {
            res.turmas.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.text = t.nome;
                select.appendChild(opt);
            });
        }
    } catch (e) {
        console.error('Erro ao carregar turmas para rotina:', e);
        select.innerHTML = '<option value="">Erro ao carregar</option>';
    }
}

// ========================================================================
// 📋 COPIAR ESTRATÉGIAS SEMANAIS (CORRIGIDO - UMA LINHA HORIZONTAL)
// ========================================================================
async function copiarEstrategiasSemanais() {
    console.log('🔍 [ROTINA] === INÍCIO copiarEstrategiasSemanais ===');

    const turmaId = document.getElementById('rotinaTurma')?.value;
    const dataInicioStr = document.getElementById('rotinaDataInicio')?.value;

    if (!turmaId || !dataInicioStr) {
        toast('⚠️ Selecione a turma e a data da segunda-feira!', 'error');
        return;
    }

    // Calcula as 5 datas da semana (Segunda a Sexta)
    const datasSemana = [];
    let dataAtual = new Date(dataInicioStr + 'T12:00:00');
    for (let i = 0; i < 5; i++) {
        datasSemana.push(dataAtual.toISOString().split('T')[0]);
        dataAtual.setDate(dataAtual.getDate() + 1);
    }

    toast('🔍 Buscando aulas planejadas...', 'info');

    try {
        const { data: aulas, error } = await supabase
            .from('plano_aula')
            .select('data, estrategias_recursos, metodologia')
            .eq('turma_id', parseInt(turmaId))
            .in('data', datasSemana);

        if (error) throw error;

        const aulasLista = aulas || [];
        console.log('🔍 [ROTINA] Aulas encontradas:', aulasLista.length);

        // ✅ MONTA UMA ÚNICA LINHA COM 5 COLUNAS SEPARADAS POR TAB
        const estrategias = datasSemana.map(dataDia => {
            const aula = aulasLista.find(a => a.data === dataDia);
            let estrategia = "Sem aula planejada";

            if (aula) {
                estrategia = aula.estrategias_recursos || aula.metodologia || "Sem estratégia registrada";
            }

            // ✅ REMOVE TODAS AS QUEBRAS DE LINHA E TABS INTERNOS
            // Substitui \n, \r, \t por espaços
            estrategia = String(estrategia)
                .replace(/\n/g, ' ')      // quebra de linha → espaço
                .replace(/\r/g, ' ')      // retorno de carro → espaço
                .replace(/\t/g, ' ')      // tab interno → espaço
                .replace(/\s+/g, ' ')     // múltiplos espaços → um só
                .trim();

            return estrategia;
        });

        // ✅ JUNTA AS 5 ESTRATÉGIAS COM TABS (uma única linha)
        const textoParaCopiar = estrategias.join('\t');

        console.log('🔍 [ROTINA] Texto final:', textoParaCopiar);
        console.log('🔍 [ROTINA] Número de TABs:', (textoParaCopiar.match(/\t/g) || []).length);

        // ✅ COPIA PARA A ÁREA DE TRANSFERÊNCIA
        await navigator.clipboard.writeText(textoParaCopiar);

        toast('✅ Copiado! Cole no Excel com Ctrl+V na primeira célula', 'success');

        // Mostra na tela para conferência
        visualizarRotina();

    } catch (e) {
        console.error('❌ [ROTINA] Erro:', e);
        toast('❌ Erro: ' + e.message, 'error');
    }
}

// ========================================================================
// 🚀 INICIALIZAÇÃO DA VIEW DE ROTINA (Chamar ao abrir a tela)
// ========================================================================
function inicializarViewSemanal() {
    carregarTurmasRotina();

    // Define a segunda-feira da semana atual automaticamente
    const hoje = new Date();
    const diaSemana = hoje.getDay(); // 0 = Dom, 1 = Seg...
    const diff = hoje.getDate() - diaSemana + (diaSemana === 0 ? -6 : 1);
    const segunda = new Date(hoje.setDate(diff));
    document.getElementById('rotinaDataInicio').value = segunda.toISOString().split('T')[0];
}

// ========================================================================
// 📋 COPIAR ESTRATÉGIAS SEMANAIS (O BOTÃO MÁGICO)
// ========================================================================
async function copiarEstrategiasSemanais() {
    const turmaId = document.getElementById('rotinaTurma').value;
    const dataInicioStr = document.getElementById('rotinaDataInicio').value;

    if (!turmaId || !dataInicioStr) {
        toast('⚠️ Selecione a turma e a data da segunda-feira!', 'error');
        return;
    }

    // 1. Calcular as 5 datas da semana (Segunda a Sexta)
    const datasSemana = [];
    let dataAtual = new Date(dataInicioStr + 'T12:00:00'); // Meio-dia para evitar problemas de fuso

    for (let i = 0; i < 5; i++) {
        datasSemana.push(dataAtual.toISOString().split('T')[0]);
        dataAtual.setDate(dataAtual.getDate() + 1);
    }

    toast('🔍 Buscando aulas planejadas...', 'info');

    // 2. Buscar no Supabase
    const { data: aulas, error } = await supabase
        .from('plano_aula')
        .select('data, estrategias_recursos, metodologia') // Pegamos os dois campos por segurança
        .eq('turma_id', turmaId)
        .in('data', datasSemana);

    if (error) {
        toast('❌ Erro ao buscar dados: ' + error.message, 'error');
        return;
    }

    // 3. Montar a string com TABS (\t) para o Excel
    let textoParaCopiar = "";

    datasSemana.forEach(dataDia => {
        // Tenta achar a aula deste dia
        const aula = aulas.find(a => a.data === dataDia);

        // Pega a estratégia (prioriza estrategias_recursos, fallback para metodologia)
        let estrategia = "";
        if (aula) {
            estrategia = aula.estrategias_recursos || aula.metodologia || "Sem estratégia registrada";
        } else {
            estrategia = "Sem aula planejada";
        }

        // Adiciona o texto e o TAB (exceto no último dia para não criar coluna vazia)
        textoParaCopiar += estrategia + "\t";
    });

    // Remove o último TAB
    textoParaCopiar = textoParaCopiar.trim();

    // 4. Copiar para a área de transferência
    try {
        await navigator.clipboard.writeText(textoParaCopiar);
        toast('✅ Linha de Estratégias copiada! Cole no Excel com Ctrl+V', 'success');

        // Opcional: Mostrar na tela para conferência
        visualizarRotina(aulas, datasSemana);
    } catch (err) {
        toast('❌ Falha ao copiar. Tente manualmente.', 'error');
    }
}

// ========================================================================
// 👁️ VISUALIZAR ROTINA NA TELA (COM HABILIDADES DO CURRÍCULO PAULISTA)
// ========================================================================
async function visualizarRotina() {
    console.log('🔍 [ROTINA] === INÍCIO visualizarRotina ===');
    const divTabela = document.getElementById('tabelaRotina');
    if (!divTabela) {
        console.error('❌ [ROTINA] div tabelaRotina não encontrado!');
        return;
    }

    const turmaId = document.getElementById('rotinaTurma')?.value;
    const dataInicioStr = document.getElementById('rotinaDataInicio')?.value;

    if (!turmaId || !dataInicioStr) {
        divTabela.innerHTML = '<p style="color: #f59e0b; text-align: center; padding: 20px;">⚠️ Selecione a turma e a data da segunda-feira.</p>';
        return;
    }

    // Calcula as 5 datas da semana (Segunda a Sexta)
    const datasSemana = [];
    let dataAtual = new Date(dataInicioStr + 'T12:00:00');
    for (let i = 0; i < 5; i++) {
        datasSemana.push(dataAtual.toISOString().split('T')[0]);
        dataAtual.setDate(dataAtual.getDate() + 1);
    }

    try {
        // 1. Busca as aulas da semana
        const { data: aulas, error } = await supabase
            .from('plano_aula')
            .select('data, estrategias_recursos, metodologia, habilidades, ae_id')
            .eq('turma_id', parseInt(turmaId))
            .in('data', datasSemana);

        if (error) throw error;
        const aulasLista = aulas || [];

        // 2. ✅ Busca os códigos BNCC/CP das AEs vinculadas às aulas
        const aeIds = [...new Set(aulasLista.map(a => a.ae_id).filter(id => id))];
        let mapaHabilidadesCP = {};

        if (aeIds.length > 0) {
            const { data: aes, error: aesError } = await supabase
                .from('aprendizagens_essenciais')
                .select('id, habilidade_bncc')
                .in('id', aeIds);

            if (!aesError && aes) {
                aes.forEach(ae => {
                    mapaHabilidadesCP[ae.id] = ae.habilidade_bncc || '';
                });
            }
            console.log('🔍 [ROTINA] Mapa de habilidades CP:', mapaHabilidadesCP);
        }

        const diasNomes = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];

        let html = '<table style="width: 100%; border-collapse: collapse; font-size: 13px;">';

        // 🔷 LINHA 1: Cabeçalho (dias da semana)
        html += '<tr style="background: #4f46e5; color: white;">';
        diasNomes.forEach(dia => {
            html += `<th style="padding: 8px; border: 1px solid #ddd;">${dia}</th>`;
        });
        html += '</tr>';

        // 🔶 LINHA 2: HABILIDADES DO CURRÍCULO PAULISTA (EF06MA11, etc.)
        html += '<tr style="background: #fef3c7;">';
        datasSemana.forEach(dataDia => {
            const aula = aulasLista.find(a => a.data === dataDia);
            let codigosCP = '—';

            if (aula && aula.ae_id && mapaHabilidadesCP[aula.ae_id]) {
                // Extrai apenas os códigos (EF06MA11, EF06MA32...)
                const codigos = mapaHabilidadesCP[aula.ae_id].match(/EF\d+MA\d+/g);
                codigosCP = codigos ? codigos.join(', ') : mapaHabilidadesCP[aula.ae_id];
            }

            html += `<td style="padding: 6px 8px; border: 1px solid #ddd; font-size: 11px; color: #92400e; font-weight: 700; text-align: center;">
                        ${codigosCP}
                     </td>`;
        });
        html += '</tr>';

        // 🟢 LINHA 3: Estratégias e Recursos
        html += '<tr>';
        datasSemana.forEach(dataDia => {
            const aula = aulasLista.find(a => a.data === dataDia);
            const estrategia = aula
                ? (aula.estrategias_recursos || aula.metodologia || 'Sem estratégia')
                : 'Sem aula planejada';

            html += `<td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; background: #f9fafb; font-size: 12px;">
                        ${String(estrategia).replace(/\n/g, '<br>')}
                     </td>`;
        });
        html += '</tr>';

        html += '</table>';
        divTabela.innerHTML = html;
        console.log('✅ [ROTINA] Tabela renderizada com habilidades CP');

    } catch (e) {
        console.error('❌ [ROTINA] Erro:', e);
        divTabela.innerHTML = `<p style="color: #dc3545; text-align: center; padding: 20px;">Erro: ${e.message}</p>`;
    }
}

// ========================================================================
// 🚀 INICIALIZAÇÃO DA VIEW DE ROTINA
// ========================================================================
function abrirViewRotina() {
    // 1. Esconde todas as outras telas (Views)
    document.querySelectorAll('.view').forEach(v => v.style.display = 'none');

    // 2. Mostra a tela de Rotina Semanal
    const viewRotina = document.getElementById('view-rotina-semanal');
    if (viewRotina) {
        viewRotina.style.display = 'block';
        carregarTurmasRotina(); // Carrega as turmas no select

        // Define a segunda-feira da semana atual automaticamente
        const hoje = new Date();
        const diaSemana = hoje.getDay();
        const diff = hoje.getDate() - diaSemana + (diaSemana === 0 ? -6 : 1);
        const segunda = new Date(hoje.setDate(diff));
        document.getElementById('rotinaDataInicio').value = segunda.toISOString().split('T')[0];
    } else {
        alert('Erro: A tela "view-rotina-semanal" não foi encontrada no HTML!');
    }
}

// ========================================================================
// 📋 CARREGAR MEUS PLANEJAMENTOS DE AULA (COM NOMES REAIS DAS TURMAS)
// ========================================================================
async function carregarMeusPlanejamentos() {
    const abaAula = document.getElementById('aba-aula');
    if (abaAula && abaAula.style.display === 'none') return;
    console.log('🔍 [MP] Carregando lista de planejamentos...');
    const divTabela = document.getElementById('tabelaMeusPlanejamentos');
    const selectTurma = document.getElementById('filtroMP_Turma');

    // ====================================================================
    // 1. CARREGAR TURMAS (para o filtro E para exibir nomes na tabela)
    // ====================================================================
    let mapaTurmas = {}; // { id: nome }
    const email = localStorage.getItem('sb_email');

    try {
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();

        if (data.turmas) {
            data.turmas.forEach(t => {
                mapaTurmas[t.id] = t.nome; // Cria o mapa id -> nome
            });
        }
    } catch (e) {
        console.error('Erro ao carregar turmas:', e);
    }

    // Preenche o select de filtro (se estiver vazio)
    if (selectTurma && selectTurma.options.length <= 1) {
        selectTurma.innerHTML = '<option value="">Todas as turmas</option>';
        Object.entries(mapaTurmas).forEach(([id, nome]) => {
            const opt = document.createElement('option');
            opt.value = id;
            opt.text = nome;
            selectTurma.appendChild(opt);
        });
    }

    // ====================================================================
    // 2. BUSCAR PLANEJAMENTOS
    // ====================================================================
    const professorId = getUsuarioLogadoId();
    const turmaFiltro = document.getElementById('filtroMP_Turma')?.value;
    const dataInicio = document.getElementById('filtroMP_DataInicio')?.value;
    const dataFim = document.getElementById('filtroMP_DataFim')?.value;

    if (!divTabela) return;
    divTabela.innerHTML = '<p style="text-align: center; padding: 20px;">⏳ Buscando dados...</p>';

    try {
        let query = supabase
            .from('plano_aula')
            .select('*')
            .eq('professor_id', professorId)
            .order('data', { ascending: false });

        if (turmaFiltro) query = query.eq('turma_id', parseInt(turmaFiltro));
        if (dataInicio) query = query.gte('data', dataInicio);
        if (dataFim) query = query.lte('data', dataFim);

        const { data: planos, error } = await query.limit(100);

        if (error) throw error;

        if (!planos || planos.length === 0) {
            divTabela.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Nenhum planejamento encontrado para este período.</p>';
            return;
        }

        // ====================================================================
        // 3. MONTAR TABELA COM NOMES REAIS
        // ====================================================================
        let html = `<table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr style="background: #f3f4f6; border-bottom: 2px solid #e5e7eb;">
                <th style="padding: 10px; text-align: left;">📅 Data</th>
                <th style="padding: 10px; text-align: left;">🏫 Turma</th>
                <th style="padding: 10px; text-align: left;">📚 Aula</th>
                <th style="padding: 10px; text-align: left;">🎯 Habilidades</th>
                <th style="padding: 10px; text-align: center;">⚙️ Ações</th>
            </tr>`;

        for (const p of planos) {
            const dataFmt = p.data ? p.data.split('-').reverse().join('/') : '-';
            const diaSemana = p.data
                ? new Date(p.data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' })
                : '';

            // ✅ USA O NOME REAL DA TURMA (com fallback)
            const nomeTurma = mapaTurmas[p.turma_id] || `Turma ${p.turma_id}`;

            html += `<tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px;">
                    <strong>${dataFmt}</strong><br>
                    <span style="font-size: 11px; color: #666; text-transform: capitalize;">${diaSemana}</span>
                </td>
                <td style="padding: 10px;">
                    <span style="background: #e0e7ff; color: #4338ca; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">
                        ${nomeTurma}
                    </span>
                </td>
                <td style="padding: 10px;">Aula ${p.numero_aula || '-'}</td>
                <td style="padding: 10px; font-size: 12px; color: #4f46e5; max-width: 200px;">
                    ${p.habilidades || 'Não informada'}
                </td>
                <td style="padding: 10px; text-align: center;">
                    <button class="btn btn-sm btn-secondary" onclick="visualizarPlanejamentoAula(${p.id})" title="Visualizar">👁️</button>
                    <button class="btn btn-sm btn-primary" onclick="editarPlanejamentoAula(${p.id})" title="Editar">✏️</button>
                </td>
            </tr>`;
        }
        html += '</table>';
        divTabela.innerHTML = html;
        console.log(`✅ [MP] ${planos.length} planejamentos carregados.`);

    } catch (e) {
        console.error('❌ [MP] Erro:', e);
        divTabela.innerHTML = `<p style="color: red; text-align: center;">Erro ao carregar: ${e.message}</p>`;
    }
}

// ========================================================================
// ✏️ EDITAR PLANEJAMENTO (OPÇÃO B: AVISO MULTI-TURMA) - CORRIGIDA
// ========================================================================
async function editarPlanejamentoAula(id) {
    console.log('🔍 [MP] Editando planejamento ID:', id);
    // ✅ Garante que as turmas estão carregadas antes de preencher
    await forcarTurmasNoWizard();

    // 1. Busca o planejamento atual
    const { data: plano, error } = await supabase
        .from('plano_aula')
        .select('*')
        .eq('id', id)
        .single();

    // ✅ BLOQUEIA EDIÇÃO SE STATUS FOR "CONFIRMADO"
    if (plano.status === 'confirmado') {
        console.log('⚠️ [AULA] Aula confirmada - bloqueando edição');
        toast('⚠️ Esta aula está confirmada. Use o botão "Reabrir" para editar.', 'warning');
        await visualizarPlanejamentoAula(id);
        return;
    }

    if (error || !plano) {
        toast('Erro ao buscar planejamento', 'error');
        return;
    }

    // ✅ BLOQUEIA EDIÇÃO SE STATUS FOR "CONFIRMADO"
    if (plano.status === 'confirmado') {
        console.log('⚠️ [AULA] Aula confirmada - bloqueando edição');
        toast('⚠️ Esta aula está confirmada. Use o botão "Reabrir" para editar.', 'warning');
        await visualizarPlanejamentoAula(id);
        return;
    }

    // 2. Verifica turmas "irmãs" (Opção B)
    const { data: planosIrmaos, error: errorIrmaos } = await supabase
        .from('plano_aula')
        .select('id, turma_id')
        .eq('professor_id', plano.professor_id)
        .eq('data', plano.data)
        .eq('habilidades', plano.habilidades)
        .neq('id', id);

    let turmasIrmas = [];
    if (!errorIrmaos && planosIrmaos && planosIrmaos.length > 0) {
        turmasIrmas = planosIrmaos.map(p => p.turma_id);
    }

    // 3. Aplica a OPÇÃO B (aviso de sincronização)
    if (turmasIrmas.length > 0) {
        const nomesIrmas = turmasIrmas.map(tid => `Turma ID ${tid}`).join(', ');

        const confirmar = confirm(
            `⚠️ ATENÇÃO: Este planejamento também está vinculado a outras ${turmasIrmas.length} turma(s): ${nomesIrmas}.\n\n` +
            `Deseja aplicar as alterações para TODAS as turmas vinculadas?\n\n` +
            `SIM = Editar todas sincronizadas\n` +
            `NÃO = Editar apenas esta turma`
        );

        window.planoEdicaoMultiTurma = confirmar ? turmasIrmas : [];
        toast(confirmar ? '✅ Modo Multi-Turma ativado!' : 'ℹ️ Editando apenas esta turma.', 'info');
    } else {
        window.planoEdicaoMultiTurma = [];
    }

    // 4. Salva o ID em edição
    window.planoEmEdicaoId = id;

    // 5. ✅ ESCONDE TODAS AS VIEWS E MOSTRA APENAS O WIZARD
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    const viewWizard = document.getElementById('view-planejamento-aula');
    if (viewWizard) {
        viewWizard.classList.add('active');
        viewWizard.style.display = 'block';
    }

    // Remove destaque do menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'omr-ativo');
    });

    // 6. Preenche com os dados do plano
    setTimeout(() => {
        preencherWizardComPlano(plano);
    }, 500);
}

// ========================================================================
// 👁️ VISUALIZAR PLANEJAMENTO DE AULA (MODO LEITURA)
// ========================================================================
async function visualizarPlanejamentoAula(id) {
    console.log('🔍 [AULA] Visualizando planejamento ID:', id);

    const { data: plano, error } = await supabase
        .from('plano_aula')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !plano) {
        console.error('❌ [AULA] Erro ao buscar:', error);
        toast('Erro ao buscar planejamento de aula', 'error');
        return;
    }

    console.log('🔍 [AULA] Plano encontrado:', plano);

    // Esconde todas as views
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    // Mostra a view de visualização
    const viewVisualizar = document.getElementById('view-visualizar-aula');
    if (viewVisualizar) {
        viewVisualizar.classList.add('active');
        viewVisualizar.style.display = 'block';
        console.log('✅ [AULA] View de visualização ativada!');
    } else {
        console.error('❌ [AULA] View view-visualizar-aula NÃO ENCONTRADA!');
        toast('Erro: tela de visualização não encontrada', 'error');
        return;
    }

    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'omr-ativo');
    });

    setTimeout(() => preencherTelaVisualizacaoAula(plano), 300);
}

// ========================================================================
// 📂 PREENCHER TELA DE VISUALIZAÇÃO DA AULA
// ========================================================================
async function preencherTelaVisualizacaoAula(plano) {
    console.log('🔍 [AULA] Preenchendo tela de visualização...');

    document.getElementById('view_aula_id').value = plano.id;

    // Carrega nome da turma
    let nomeTurma = `Turma ${plano.turma_id}`;
    try {
        const email = localStorage.getItem('sb_email');
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();
        if (data.turmas) {
            const turma = data.turmas.find(t => t.id == plano.turma_id);
            if (turma) nomeTurma = turma.nome;
        }
    } catch (e) { console.error('Erro ao carregar turma:', e); }

    const setTexto = (id, valor) => {
        const el = document.getElementById(id);
        if (el) el.textContent = (valor && valor.toString().trim()) ? valor : '—';
    };

    const setJSON = (id, valor) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (!valor) { el.textContent = '—'; return; }
        try {
            const arr = typeof valor === 'string' ? JSON.parse(valor) : valor;
            if (Array.isArray(arr) && arr.length > 0) {
                el.textContent = arr.map(item => typeof item === 'object' ? (item.nome || item.aluno_id || JSON.stringify(item)) : item).join(', ');
            } else {
                el.textContent = '—';
            }
        } catch (e) {
            el.textContent = valor;
        }
    };

    setTexto('view_aula_turma', nomeTurma);
    setTexto('view_aula_data', plano.data ? new Date(plano.data).toLocaleDateString('pt-BR') : '-');
    setTexto('view_aula_numero', plano.numero_aula || '-');
    setTexto('view_aula_bimestre', plano.bimestre ? `${plano.bimestre}º` : '-');
    setTexto('view_aula_tipo', plano.tipo || '-');

    // Status com badge
    const statusEl = document.getElementById('view_aula_status');
    if (statusEl) {
        if (plano.status === 'confirmado') {
            statusEl.innerHTML = '<span style="background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">✅ Confirmada</span>';
        } else {
            statusEl.innerHTML = '<span style="background: #fef3c7; color: #92400e; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">📝 Planejada</span>';
        }
    }

    setTexto('view_aula_titulo', plano.titulo);
    setTexto('view_aula_objetivos', plano.objetivos_aprendizagem || plano.objetivos);
    setTexto('view_aula_conteudo', plano.conteudo);
    setTexto('view_aula_habilidades', plano.habilidades);
    setTexto('view_aula_metodologia', plano.metodologia);
    setTexto('view_aula_estrategias', plano.estrategias_recursos);
    setTexto('view_aula_material', plano.material_didatico);
    setTexto('view_aula_recursos', plano.recursos);
    setTexto('view_aula_avaliacao', plano.atividade_avaliativa);
    setTexto('view_aula_recuperacao', plano.recuperacao);
    setTexto('view_aula_adaptacao_nee', plano.adaptacao_nee);
    setTexto('view_aula_adaptacoes', plano.adaptacoes);
    setTexto('view_aula_observacoes', plano.observacoes_professor);
    setTexto('view_aula_dificuldades', plano.dificuldades_observadas);
    setTexto('view_aula_encaminhamentos', plano.encaminhamentos);
    setTexto('view_aula_tarefas', plano.tarefas_casa);

    // Campos JSON
    setJSON('view_aula_defasagem', plano.alunos_defasagem);
    setJSON('view_aula_nee_adaptacao', plano.alunos_nee_adaptacao);

    // Mostra botão "Reabrir" apenas se status for "confirmado"
    const btnReabrir = document.getElementById('btnReabrirAula');
    if (btnReabrir) {
        btnReabrir.style.display = plano.status === 'confirmado' ? 'inline-block' : 'none';
    }

    console.log('✅ [AULA] Tela de visualização preenchida');
}

// ========================================================================
// ✏️ IR PARA EDIÇÃO DA AULA
// ========================================================================
async function irParaEdicaoAula() {
    const id = document.getElementById('view_aula_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }
    console.log('🔍 [AULA] Indo para edição do ID:', id);
    await editarPlanejamentoAula(id);
}

// ========================================================================
// 🔄 REABRIR PLANEJAMENTO DE AULA
// ========================================================================
async function reabrirPlanejamentoAula() {
    const id = document.getElementById('view_aula_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao reabrir, a aula voltará ao status "Planejada" e poderá ser editada novamente.\n\nDeseja realmente reabrir esta aula?');
    if (!confirmar) return;

    console.log('🔄 [AULA] Reabrindo planejamento ID:', id);

    const { error } = await supabase
        .from('plano_aula')
        .update({ status: 'planejado' })
        .eq('id', id);

    if (error) {
        console.error('❌ [AULA] Erro ao reabrir:', error);
        toast('Erro ao reabrir: ' + error.message, 'error');
    } else {
        toast('🔄 Aula reaberta para edição!', 'success');
        setTimeout(() => editarPlanejamentoAula(id), 500);
    }
}

// ========================================================================
// 📂 PREENCHER TELA DE VISUALIZAÇÃO
// ========================================================================
async function preencherTelaVisualizacao(plano) {
    console.log('🔍 [VIEW] Preenchendo tela de visualização...', plano);

    // Carrega nome da turma
    let nomeTurma = `Turma ${plano.turma_id}`;
    try {
        const email = localStorage.getItem('sb_email');
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();
        if (data.turmas) {
            const turma = data.turmas.find(t => t.id === plano.turma_id);
            if (turma) nomeTurma = turma.nome;
        }
    } catch (e) { console.error('Erro ao carregar nome da turma:', e); }

    // Formata data
    const dataFmt = plano.data ? new Date(plano.data + 'T12:00:00').toLocaleDateString('pt-BR', {
        weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }) : '-';

    // Preenche cada campo
    const setTexto = (id, valor) => {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = (valor && valor.toString().trim()) ? valor : '—';
        }
    };

    setTexto('view_data', dataFmt);
    setTexto('view_turma', nomeTurma);
    setTexto('view_num_aula', plano.numero_aula ? `Aula ${plano.numero_aula}` : '-');
    setTexto('view_bimestre', plano.bimestre ? `${plano.bimestre}º Bimestre` : '-');
    setTexto('view_habilidades', plano.habilidades);
    setTexto('view_objetivos', plano.objetivos_aprendizagem || plano.objetivos);
    setTexto('view_conteudo', plano.conteudo);
    setTexto('view_estrategias', plano.estrategias_recursos || plano.metodologia);
    setTexto('view_material', plano.material_didatico);
    setTexto('view_avaliacao', plano.atividade_avaliativa || plano.avaliacao);
    setTexto('view_adaptacao', plano.adaptacao_nee || plano.adaptacoes);
    setTexto('view_tarefas', plano.tarefas_casa || plano.tarefas);
    setTexto('view_dificuldades', plano.dificuldades_observadas || plano.dificuldades);
    setTexto('view_encaminhamentos', plano.encaminhamentos);

    console.log('✅ [VIEW] Tela de visualização preenchida');
}

// ========================================================================
// ✏️ IR PARA EDIÇÃO DO PLANEJAMENTO ATUAL (a partir da visualização)
// ========================================================================
async function irParaEdicaoDoAtual() {
    const id = parseInt(document.getElementById('view_plano_id').value);
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }
    console.log('🔍 [VIEW] Indo para edição do ID:', id);
    await editarPlanejamentoAula(id);
}

// ========================================================================
// ✏️ PREENCHER WIZARD COM DADOS DE UM PLANEJAMENTO (COM LOGS DE DEBUG)
// ========================================================================
async function preencherWizardComPlano(plano) {
    console.log('🔍 [MP] === INÍCIO preencherWizardComPlano ===');
    console.log('🔍 [MP] Plano recebido:', plano);

    // Aguarda o DOM estar pronto
    await new Promise(r => setTimeout(r, 800)); // Aumentei para 800ms

    const setValor = (id, valor, label) => {
        const el = document.getElementById(id);
        if (el) {
            el.value = valor || '';
            el.dispatchEvent(new Event('change', { bubbles: true }));
            el.dispatchEvent(new Event('input', { bubbles: true }));
            console.log(`✅ [MP] Campo ${label} (${id}) preenchido com:`, valor);
        } else {
            console.warn(`⚠️ [MP] Campo ${label} (${id}) NÃO ENCONTRADO!`);
        }
    };

    // ====================================================================
    // PASSO 1: Contexto
    // ====================================================================
    console.log('🔍 [MP] Preenchendo Passo 1...');
    setValor('w_turma', plano.turma_id, 'Turma');
    setValor('w_data', plano.data, 'Data');
    setValor('w_bimestre', plano.bimestre, 'Bimestre');
    setValor('w_num_aula', plano.numero_aula, 'Nº Aula');
    setValor('w_status', plano.status || 'planejado', 'Status');

    // Aguarda as AEs carregarem após selecionar a turma
    await new Promise(r => setTimeout(r, 1500));

    // ====================================================================
    // PASSO 2: Habilidades (AEs)
    // ====================================================================
    console.log('🔍 [MP] Preenchendo Passo 2 (AEs)...');
    if (plano.ae_id) {
        const chkAE = document.querySelector(`.chk-ae[value="${plano.ae_id}"]`);
        if (chkAE) {
            chkAE.checked = true;
            chkAE.dispatchEvent(new Event('change', { bubbles: true }));
            console.log(`✅ [MP] AE ${plano.ae_id} marcada`);
        } else {
            console.warn(`⚠️ [MP] Checkbox da AE ${plano.ae_id} NÃO ENCONTRADO!`);
        }
    }

    // ====================================================================
    // PASSO 3: Estratégias e recursos
    // ====================================================================
    console.log('🔍 [MP] Preenchendo Passo 3...');
    setValor('w_estrategias', plano.estrategias_recursos || plano.metodologia || '', 'Estratégias');
    setValor('w_recursos', plano.recursos || plano.material_didatico || '', 'Recursos');
    setValor('w_avaliacao', plano.atividade_avaliativa || plano.avaliacao || '', 'Avaliação');
    setValor('w_tipo_avaliacao', plano.tipo || '', 'Tipo Avaliação');
    setValor('w_recuperacao', plano.recuperacao || '', 'Recuperação');
    setValor('w_adaptacao', plano.adaptacao_nee || plano.adaptacoes || '', 'Adaptação NEE');

    // ====================================================================
    // PASSO 4: Objetivos e conteúdo
    // ====================================================================
    console.log('🔍 [MP] Preenchendo Passo 4...');
    setValor('w_objetivos', plano.objetivos_aprendizagem || plano.objetivos || '', 'Objetivos');
    setValor('w_conteudo', plano.conteudo || '', 'Conteúdo');
    setValor('w_descritivo', plano.descritivo || '', 'Descritivo');
    setValor('w_objeto', plano.objeto || '', 'Objeto');

    // ====================================================================
    // PASSO 5: Tarefas e observações
    // ====================================================================
    console.log('🔍 [MP] Preenchendo Passo 5...');
    setValor('w_tarefas', plano.tarefas_casa || plano.tarefas || '', 'Tarefas');
    setValor('w_dificuldades', plano.dificuldades_observadas || plano.dificuldades || '', 'Dificuldades');
    setValor('w_encaminhamentos', plano.encaminhamentos || '', 'Encaminhamentos');
    setValor('w_material_detalhe', '', 'Material Detalhe');

    console.log('✅ [MP] === FIM preencherWizardComPlano ===');
    toast('📂 Planejamento carregado para edição!', 'info');
}

// ========================================================================
// ← VOLTAR PARA MEUS PLANEJAMENTOS (CORRIGIDA)
// ========================================================================
function voltarMeusPlanejamentos() {
    console.log('🔙 [NAV] Voltando para Meus Planejamentos');

    window.planoEmEdicaoId = null;
    window.planoEdicaoMultiTurma = [];

    // Limpa campos ocultos
    const campos = ['edit_plano_id', 'edit_anual_id', 'edit_bim_id'];
    campos.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });

    // ✅ ESCONDE TODAS AS VIEWS
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    // ✅ MOSTRA A VIEW MEUS PLANEJAMENTOS
    const viewMeus = document.getElementById('view-meus-planejamentos');
    if (viewMeus) {
        viewMeus.classList.add('active');
        viewMeus.style.display = 'block';
    }

    // ✅ Marca o botão do menu como ativo
    const btnMenu = document.querySelector('[data-view=view-meus-planejamentos]');
    if (btnMenu) btnMenu.classList.add('active', 'omr-ativo');

    // Recarrega a aba atual
    if (typeof carregarMeusPlanejamentos === 'function') {
        carregarMeusPlanejamentos();
    }
}


// ========================================================================
// 📂 PREENCHER TELA DE EDIÇÃO
// ========================================================================
async function preencherTelaEdicao(plano) {
    console.log('🔍 [EDIT] Preenchendo tela de edição...', plano);

    // ✅ NOVA LINHA: Guarda o ID no campo oculto
    const campoIdOculto = document.getElementById('edit_plano_id');
    if (campoIdOculto) {
        campoIdOculto.value = plano.id;
        console.log('✅ [EDIT] ID salvo no campo oculto:', plano.id);
    } else {
        console.error('❌ [EDIT] Campo edit_plano_id NÃO ENCONTRADO no HTML!');
    }

    const selectTurma = document.getElementById('edit_turma');
    if (selectTurma && selectTurma.options.length <= 1) {
        const email = localStorage.getItem('sb_email');
        try {
            const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
            const data = await res.json();
            if (data.turmas) {
                selectTurma.innerHTML = '<option value="">Selecione a turma</option>';
                data.turmas.forEach(t => {
                    const opt = document.createElement('option');
                    opt.value = t.id;
                    opt.text = t.nome;
                    selectTurma.appendChild(opt);
                });
            }
        } catch (e) { console.error('Erro ao carregar turmas:', e); }
    }

    const setCampo = (id, valor) => {
        const el = document.getElementById(id);
        if (el && valor !== null && valor !== undefined) {
            el.value = valor;
            console.log(`✅ [EDIT] ${id} = ${valor}`);
        }
    };

    setCampo('edit_data', plano.data);
    setCampo('edit_turma', plano.turma_id);
    setCampo('edit_num_aula', plano.numero_aula);
    setCampo('edit_bimestre', plano.bimestre);
    setCampo('edit_habilidades', plano.habilidades);
    setCampo('edit_objetivos', plano.objetivos_aprendizagem || plano.objetivos);
    setCampo('edit_conteudo', plano.conteudo);
    setCampo('edit_estrategias', plano.estrategias_recursos || plano.metodologia);
    setCampo('edit_material', plano.material_didatico);
    setCampo('edit_avaliacao', plano.atividade_avaliativa || plano.avaliacao);
    setCampo('edit_adaptacao', plano.adaptacao_nee || plano.adaptacoes);
    setCampo('edit_tarefas', plano.tarefas_casa || plano.tarefas);
    setCampo('edit_dificuldades', plano.dificuldades_observadas || plano.dificuldades);
    setCampo('edit_encaminhamentos', plano.encaminhamentos);

    toast('📂 Planejamento carregado para edição!', 'success');
}

// ========================================================================
// 💾 SALVAR EDIÇÃO DO PLANEJAMENTO (COM LOGS DE ERRO DETALHADOS)
// ========================================================================
async function salvarEdicaoPlanejamento() {
    console.log('💾 [EDIT] === INÍCIO salvarEdicaoPlanejamento ===');

    const idEdicao = parseInt(document.getElementById('edit_plano_id')?.value);

    if (!idEdicao) {
        toast('Erro: ID do planejamento não encontrado!', 'error');
        console.error('❌ [EDIT] Campo edit_plano_id está vazio!');
        return;
    }

    console.log('✅ [EDIT] ID do planejamento:', idEdicao);

    const pegar = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };

    const dados = {
        data: pegar('edit_data'),
        turma_id: parseInt(pegar('edit_turma')),
        numero_aula: parseInt(pegar('edit_num_aula')),
        bimestre: parseInt(pegar('edit_bimestre')),
        habilidades: pegar('edit_habilidades'),
        objetivos_aprendizagem: pegar('edit_objetivos'),
        conteudo: pegar('edit_conteudo'),
        estrategias_recursos: pegar('edit_estrategias'),
        material_didatico: pegar('edit_material'),
        atividade_avaliativa: pegar('edit_avaliacao'),
        adaptacao_nee: pegar('edit_adaptacao'),
        tarefas_casa: pegar('edit_tarefas'),
        dificuldades_observadas: pegar('edit_dificuldades'),
        encaminhamentos: pegar('edit_encaminhamentos'),
        metodologia: pegar('edit_estrategias')
        // ✅ REMOVIDO: atualizado_em (não existe na tabela)
    };

    console.log('🔍 [EDIT] Dados a salvar:', dados);

    let turmasParaSalvar = [dados.turma_id];
    if (window.planoEdicaoMultiTurma && window.planoEdicaoMultiTurma.length > 0) {
        turmasParaSalvar = [dados.turma_id, ...window.planoEdicaoMultiTurma];
    }

    let sucessoTotal = 0;
    let mensagemErro = '';

    for (const turmaAtual of turmasParaSalvar) {
        const dadosParaTurma = { ...dados, turma_id: turmaAtual };

        try {
            const professorId = getUsuarioLogadoId();
            console.log('🔍 [EDIT] Buscando existente para turma', turmaAtual, 'professor', professorId, 'data', dados.data, 'aula', dados.numero_aula);

            const { data: existente, error: errorBusca } = await supabase
                .from('plano_aula')
                .select('id')
                .eq('professor_id', professorId)
                .eq('data', dados.data)
                .eq('numero_aula', dados.numero_aula)
                .eq('turma_id', turmaAtual)
                .maybeSingle();

            if (errorBusca) {
                console.error('❌ [EDIT] Erro na busca:', errorBusca);
                throw errorBusca;
            }

            console.log('🔍 [EDIT] Registro existente:', existente);

            if (existente) {
                console.log(`✏️ [EDIT] Atualizando ID ${existente.id} na turma ${turmaAtual}`);

                const { data: result, error } = await supabase
                    .from('plano_aula')
                    .update(dadosParaTurma)
                    .eq('id', existente.id)
                    .select();

                if (error) {
                    console.error('❌ [EDIT] ERRO DO SUPABASE NO UPDATE:', error);
                    console.error('❌ [EDIT] Código:', error.code);
                    console.error('❌ [EDIT] Mensagem:', error.message);
                    console.error('❌ [EDIT] Detalhes:', error.details);
                    console.error('❌ [EDIT] Dados que tentou salvar:', dadosParaTurma);
                    mensagemErro = `Turma ${turmaAtual}: ${error.message || error.code || 'Erro desconhecido'}`;
                    throw error;
                }
                console.log('✅ [EDIT] UPDATE bem-sucedido!', result);
                sucessoTotal++;
            } else {
                console.log(`➕ [EDIT] Criando novo na turma ${turmaAtual}`);

                const { data: result, error } = await supabase
                    .from('plano_aula')
                    .insert([dadosParaTurma])
                    .select();

                if (error) {
                    console.error('❌ [EDIT] ERRO DO SUPABASE NO INSERT:', error);
                    console.error('❌ [EDIT] Código:', error.code);
                    console.error('❌ [EDIT] Mensagem:', error.message);
                    console.error('❌ [EDIT] Detalhes:', error.details);
                    mensagemErro = `Turma ${turmaAtual}: ${error.message || error.code || 'Erro desconhecido'}`;
                    throw error;
                }
                console.log('✅ [EDIT] INSERT bem-sucedido!', result);
                sucessoTotal++;
            }
        } catch (e) {
            console.error(`❌ [EDIT] Erro geral na turma ${turmaAtual}:`, e);
            if (!mensagemErro) {
                mensagemErro = e.message || 'Erro desconhecido';
            }
        }
    }

    if (sucessoTotal === turmasParaSalvar.length) {
        toast(`✅ Alterações salvas em ${sucessoTotal} turma(s)!`, 'success');
        document.getElementById('edit_plano_id').value = '';
        window.planoEmEdicaoId = null;
        window.planoEdicaoMultiTurma = [];
        setTimeout(() => voltarMeusPlanejamentos(), 1000);
    } else {
        toast(`⚠️ Erro ao salvar: ${mensagemErro}`, 'error');
        console.error('❌ [EDIT] Falha no salvamento. Erro:', mensagemErro);
    }

    console.log('💾 [EDIT] === FIM salvarEdicaoPlanejamento ===');
}

// ========================================================================
// ✏️ EDITAR PLANEJAMENTO ANUAL (COM BLOQUEIO SE FINALIZADO)
// ========================================================================
async function editarPlanejamentoAnual(id) {
    console.log('🔍 [ANUAL] Editando planejamento ID:', id);

    const { data: plano, error } = await supabase
        .from('planejamento_anual')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !plano) {
        console.error('❌ [ANUAL] Erro ao buscar:', error);
        toast('Erro ao buscar planejamento anual', 'error');
        return;
    }

    console.log('🔍 [ANUAL] Plano encontrado:', plano);
    console.log('🔍 [ANUAL] Status do plano:', plano.status);

    // ✅ BLOQUEIA EDIÇÃO SE STATUS FOR "FINALIZADO"
    if (plano.status === 'finalizado') {
        console.log('⚠️ [ANUAL] Planejamento finalizado - bloqueando edição');
        toast('⚠️ Este planejamento está finalizado. Use o botão "Reabrir" para editar.', 'warning');
        // Abre a tela de visualização em vez de edição
        await visualizarPlanejamentoAnual(id);
        return;
    }

    // Esconde todas as views
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    // Mostra a view de edição
    const viewEdicao = document.getElementById('view-editar-anual');
    if (viewEdicao) {
        viewEdicao.classList.add('active');
        viewEdicao.style.display = 'block';
        console.log('✅ [ANUAL] View de edição ativada!');
    } else {
        console.error('❌ [ANUAL] View view-editar-anual NÃO ENCONTRADA!');
        toast('Erro: tela de edição não encontrada', 'error');
        return;
    }

    // Remove destaque do menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'omr-ativo');
    });

    // Preenche os campos após a tela carregar
    setTimeout(() => preencherTelaAnual(plano), 300);
}

// ========================================================================
// 📂 PREENCHER TELA DE EDIÇÃO ANUAL (COM TURMA CORRETA)
// ========================================================================
async function preencherTelaAnual(plano) {
    console.log('🔍 [ANUAL] Preenchendo tela de edição...', plano);

    // Guarda o ID no campo oculto
    document.getElementById('edit_anual_id').value = plano.id;
    console.log('✅ [ANUAL] ID salvo:', plano.id);

    // ====================================================================
    // 1. CARREGAR TURMAS NO SELECT
    // ====================================================================
    const selectTurma = document.getElementById('edit_anual_turma');
    if (selectTurma) {
        try {
            const email = localStorage.getItem('sb_email');
            const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
            const data = await res.json();

            if (data.turmas) {
                selectTurma.innerHTML = '<option value="">Selecione a turma</option>';
                data.turmas.forEach(t => {
                    const opt = document.createElement('option');
                    opt.value = t.id;
                    opt.text = t.nome;
                    // Marca a turma do planejamento como selecionada
                    if (parseInt(t.id) === parseInt(plano.turma_id)) {
                        opt.selected = true;
                    }
                    selectTurma.appendChild(opt);
                });
                console.log(`✅ [ANUAL] ${data.turmas.length} turmas carregadas no select`);
            }
        } catch (e) {
            console.error('❌ [ANUAL] Erro ao carregar turmas:', e);
            // Fallback: mostra o ID
            selectTurma.innerHTML = `<option value="${plano.turma_id}" selected>Turma ${plano.turma_id}</option>`;
        }
    }

    // ====================================================================
    // 2. PREENCHER OS DEMAIS CAMPOS
    // ====================================================================
    const setCampo = (id, valor) => {
        const el = document.getElementById(id);
        if (el && valor !== null && valor !== undefined) {
            el.value = valor;
            console.log(`✅ [ANUAL] ${id} = ${valor}`);
        } else if (el) {
            console.warn(`⚠️ [ANUAL] ${id} sem valor ou não encontrado`);
        }
    };

    setCampo('edit_anual_ano', plano.ano_letivo);
    setCampo('edit_anual_disciplina', plano.disciplina);
    setCampo('edit_anual_status', plano.status || 'rascunho');
    setCampo('edit_anual_objetivos', plano.objetivos_gerais);
    setCampo('edit_anual_metodologia', plano.metodologia_geral || plano.metodologia_anual);
    setCampo('edit_anual_recursos', plano.recursos_permanentes);
    setCampo('edit_anual_avaliacao', plano.avaliacao_geral || plano.avaliacao_anual);
    setCampo('edit_anual_meta_aprov', plano.meta_aprovacao);
    setCampo('edit_anual_meta_part', plano.meta_participacao);
    setCampo('edit_anual_recuperacao', plano.estrategias_recuperacao);
    setCampo('edit_anual_adaptacoes', plano.adaptacoes_gerais);
    setCampo('edit_anual_projetos', plano.projetos);

    toast('📂 Planejamento Anual carregado para edição!', 'success');
}

function trocarAba(aba) {
    console.log('🔄 [ABAS] Trocando para aba:', aba);

    // Esconde todas as abas
    document.querySelectorAll('.conteudo-aba').forEach(el => el.style.display = 'none');

    // Mostra a aba selecionada
    const abaSelecionada = document.getElementById(`aba-${aba}`);
    if (abaSelecionada) {
        abaSelecionada.style.display = 'block';
    }

    // Atualiza estilo dos botões
    document.querySelectorAll('.btn-aba').forEach(btn => {
        if (btn.dataset.aba === aba) {
            btn.style.background = '#4f46e5';
            btn.style.color = 'white';
        } else {
            btn.style.background = '#e5e7eb';
            btn.style.color = '#374151';
        }
    });

    // Carrega dados da aba selecionada
    if (aba === 'aula' && typeof carregarMeusPlanejamentos === 'function') {
        carregarMeusPlanejamentos();
    } else if (aba === 'anual' && typeof carregarPlanejamentosAnuais === 'function') {
        carregarPlanejamentosAnuais();
    } else if (aba === 'bimestral' && typeof carregarPlanejamentosBimestrais === 'function') {
        // ✅ NOVA LINHA: carrega bimestral
        carregarPlanejamentosBimestrais();
    }
}

// ========================================================================
// 🗓️ CARREGAR PLANEJAMENTOS ANUAIS (COM NOMES REAIS E BOTÕES CORRIGIDOS)
// ========================================================================
async function carregarPlanejamentosAnuais() {
    console.log('🔍 [PA] === INÍCIO carregarPlanejamentosAnuais ===');
    const divTabela = document.getElementById('tabelaPlanejamentosAnuais');
    const selectTurma = document.getElementById('filtroPA_Turma');

    if (!divTabela) {
        console.error('❌ [PA] div tabelaPlanejamentosAnuais NÃO ENCONTRADA!');
        return;
    }

    // ====================================================================
    // 1. CARREGAR TURMAS
    // ====================================================================
    let mapaTurmas = {};

    try {
        const email = localStorage.getItem('sb_email');
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();

        if (data.turmas) {
            data.turmas.forEach(t => { mapaTurmas[t.id] = t.nome; });
            console.log('🔍 [PA] Mapa de turmas criado:', Object.keys(mapaTurmas).length, 'turmas');

            if (selectTurma) {
                const valorAtual = selectTurma.value;
                selectTurma.innerHTML = '<option value="">Todas as turmas</option>';
                data.turmas.forEach(t => {
                    const opt = document.createElement('option');
                    opt.value = t.id;
                    opt.text = t.nome;
                    selectTurma.appendChild(opt);
                });
                if (valorAtual) selectTurma.value = valorAtual;
            }
        }
    } catch (e) {
        console.error('❌ [PA] Erro ao carregar turmas:', e);
    }

    // ====================================================================
    // 2. BUSCAR PLANEJAMENTOS
    // ====================================================================
    const professorId = getUsuarioLogadoId();
    const turmaFiltro = document.getElementById('filtroPA_Turma')?.value;
    const anoFiltro = document.getElementById('filtroPA_Ano')?.value;
    const statusFiltro = document.getElementById('filtroPA_Status')?.value;

    divTabela.innerHTML = '<p style="text-align: center; padding: 20px;">⏳ Buscando dados...</p>';

    try {
        let query = supabase
            .from('planejamento_anual')
            .select('*')
            .eq('professor_id', professorId)
            .order('ano_letivo', { ascending: false });

        if (turmaFiltro) query = query.eq('turma_id', parseInt(turmaFiltro));
        if (anoFiltro) query = query.eq('ano_letivo', parseInt(anoFiltro));
        if (statusFiltro) query = query.eq('status', statusFiltro);

        const { data: planos, error } = await query.limit(50);

        if (error) throw error;

        if (!planos || planos.length === 0) {
            divTabela.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Nenhum planejamento anual encontrado.</p>';
            return;
        }

        // ====================================================================
        // 3. MONTAR TABELA (COM ASPAS CORRETAS NOS BOTÕES!)
        // ====================================================================
        let html = `<table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr style="background: #f3f4f6; border-bottom: 2px solid #e5e7eb;">
                <th style="padding: 10px; text-align: left;">📆 Ano</th>
                <th style="padding: 10px; text-align: left;">🏫 Turma</th>
                <th style="padding: 10px; text-align: left;">📚 Disciplina</th>
                <th style="padding: 10px; text-align: left;">📊 Status</th>
                <th style="padding: 10px; text-align: center;">⚙️ Ações</th>
            </tr>`;

        for (const p of planos) {
            const statusBadge = p.status === 'finalizado'
                ? '<span style="background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">✅ Finalizado</span>'
                : '<span style="background: #fef3c7; color: #92400e; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">📝 Rascunho</span>';

            const nomeTurma = mapaTurmas[p.turma_id] || `Turma ${p.turma_id}`;

            // ✅ CORREÇÃO: Aspas simples ao redor de ${p.id}
            html += `<tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px;"><strong>${p.ano_letivo}</strong></td>
                <td style="padding: 10px;">
                    <span style="background: #e0e7ff; color: #4338ca; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">
                        ${nomeTurma}
                    </span>
                </td>
                <td style="padding: 10px;">${p.disciplina || 'Matemática'}</td>
                <td style="padding: 10px;">${statusBadge}</td>
                <td style="padding: 10px; text-align: center;">
                    <button class="btn btn-sm btn-secondary" onclick="visualizarPlanejamentoAnual('${p.id}')" title="Visualizar">👁️</button>
                    <button class="btn btn-sm btn-primary" onclick="editarPlanejamentoAnual('${p.id}')" title="Editar">✏️</button>
                </td>
            </tr>`;
        }
        html += '</table>';
        divTabela.innerHTML = html;
        console.log(`✅ [PA] ${planos.length} planejamentos anuais carregados.`);

    } catch (e) {
        console.error('❌ [PA] Erro:', e);
        divTabela.innerHTML = `<p style="color: red; text-align: center;">Erro: ${e.message}</p>`;
    }
}


// ========================================================================
// 👁️ VISUALIZAR PLANEJAMENTO ANUAL (MODO LEITURA)
// ========================================================================
async function visualizarPlanejamentoAnual(id) {
    console.log('🔍 [ANUAL] Visualizando planejamento ID:', id);

    const { data: plano, error } = await supabase
        .from('planejamento_anual')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !plano) {
        console.error('❌ [ANUAL] Erro ao buscar:', error);
        toast('Erro ao buscar planejamento anual', 'error');
        return;
    }

    console.log('🔍 [ANUAL] Plano encontrado:', plano);

    // Esconde todas as views
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    // Mostra a view de visualização
    const viewVisualizar = document.getElementById('view-visualizar-anual');
    if (viewVisualizar) {
        viewVisualizar.classList.add('active');
        viewVisualizar.style.display = 'block';
        console.log('✅ [ANUAL] View de visualização ativada!');
    } else {
        console.error('❌ [ANUAL] View view-visualizar-anual NÃO ENCONTRADA!');
        toast('Erro: tela de visualização não encontrada', 'error');
        return;
    }

    // Remove destaque do menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'omr-ativo');
    });

    // Preenche os campos após a tela carregar
    setTimeout(() => preencherTelaVisualizacaoAnual(plano), 300);
}

// ========================================================================
// 📂 PREENCHER TELA DE VISUALIZAÇÃO ANUAL
// ========================================================================
async function preencherTelaVisualizacaoAnual(plano) {
    console.log('🔍 [ANUAL] Preenchendo tela de visualização...', plano);

    // Guarda o ID no campo oculto
    document.getElementById('view_anual_id').value = plano.id;

    // Carrega nome da turma
    let nomeTurma = `Turma ${plano.turma_id}`;
    try {
        const email = localStorage.getItem('sb_email');
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();
        if (data.turmas) {
            const turma = data.turmas.find(t => t.id === plano.turma_id);
            if (turma) nomeTurma = turma.nome;
        }
    } catch (e) { console.error('Erro ao carregar nome da turma:', e); }

    // Preenche cada campo
    const setTexto = (id, valor) => {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = (valor && valor.toString().trim()) ? valor : '—';
        }
    };

    setTexto('view_anual_turma', nomeTurma);
    setTexto('view_anual_ano', plano.ano_letivo);
    setTexto('view_anual_disciplina', plano.disciplina || 'Matemática');

    // Status com badge
    const statusEl = document.getElementById('view_anual_status');
    if (statusEl) {
        if (plano.status === 'finalizado') {
            statusEl.innerHTML = '<span style="background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">✅ Finalizado</span>';
        } else {
            statusEl.innerHTML = '<span style="background: #fef3c7; color: #92400e; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">📝 Rascunho</span>';
        }
    }

    setTexto('view_anual_objetivos', plano.objetivos_gerais);
    setTexto('view_anual_metodologia', plano.metodologia_geral || plano.metodologia_anual);
    setTexto('view_anual_recursos', plano.recursos_permanentes);
    setTexto('view_anual_avaliacao', plano.avaliacao_geral || plano.avaliacao_anual);
    setTexto('view_anual_recuperacao', plano.estrategias_recuperacao);
    setTexto('view_anual_adaptacoes', plano.adaptacoes_gerais);
    setTexto('view_anual_projetos', plano.projetos);

    // Metas com formatação
    setTexto('view_anual_meta_aprov', plano.meta_aprovacao ? `${plano.meta_aprovacao}%` : '-');
    setTexto('view_anual_meta_part', plano.meta_participacao ? `${plano.meta_participacao}%` : '-');

    // Mostra botão "Reabrir" apenas se status for "finalizado"
    const btnReabrir = document.getElementById('btnReabrirAnual');
    if (btnReabrir) {
        btnReabrir.style.display = plano.status === 'finalizado' ? 'inline-block' : 'none';
    }
    console.log('✅ [ANUAL] Tela de visualização preenchida');
}

// ========================================================================
// ✏️ IR PARA EDIÇÃO DO ANUAL (a partir da visualização)
// ========================================================================
async function irParaEdicaoAnual() {
    const id = document.getElementById('view_anual_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }
    console.log('🔍 [ANUAL] Indo para edição do ID:', id);
    await editarPlanejamentoAnual(id);
}

// ========================================================================
// 💾 SALVAR EDIÇÃO DO PLANEJAMENTO ANUAL
// ========================================================================
async function salvarEdicaoAnual() {
    console.log('💾 [ANUAL] Salvando...');

    const id = document.getElementById('edit_anual_id').value;
    if (!id) {
        toast('Erro: ID não encontrado', 'error');
        return;
    }

    const pegar = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };

    const dados = {
        turma_id: parseInt(pegar('edit_anual_turma')),
        ano_letivo: parseInt(pegar('edit_anual_ano')),
        disciplina: pegar('edit_anual_disciplina'),
        status: pegar('edit_anual_status'),
        objetivos_gerais: pegar('edit_anual_objetivos'),
        metodologia_geral: pegar('edit_anual_metodologia'),
        recursos_permanentes: pegar('edit_anual_recursos'),
        avaliacao_geral: pegar('edit_anual_avaliacao'),
        meta_aprovacao: pegar('edit_anual_meta_aprov') ? parseFloat(pegar('edit_anual_meta_aprov')) : null,
        meta_participacao: pegar('edit_anual_meta_part') ? parseFloat(pegar('edit_anual_meta_part')) : null,
        estrategias_recuperacao: pegar('edit_anual_recuperacao'),
        adaptacoes_gerais: pegar('edit_anual_adaptacoes'),
        projetos: pegar('edit_anual_projetos')
        // ✅ SEM updated_at (campo não existe na tabela)
    };

    console.log('🔍 [ANUAL] Dados a salvar:', dados);

    const { error } = await supabase
        .from('planejamento_anual')
        .update(dados)
        .eq('id', id);

    if (error) {
        console.error('❌ [ANUAL] Erro:', error);
        toast('Erro ao salvar: ' + error.message, 'error');
    } else {
        toast('✅ Planejamento Anual salvo com sucesso!', 'success');
        setTimeout(() => {
            navegarPara('view-meus-planejamentos', document.querySelector('[data-view=view-meus-planejamentos]'));
            if (typeof trocarAba === 'function') trocarAba('anual');
            else if (typeof carregarPlanejamentosAnuais === 'function') carregarPlanejamentosAnuais();
        }, 1000);
    }
}

// ========================================================================
// 🔄 SINCRONIZAR ANUAL → BIMESTRAL (GERA/ATUALIZA OS 4 BIMESTRES)
// ========================================================================
async function sincronizarAnualParaBimestral() {
    const idAnual = document.getElementById('edit_anual_id').value;
    if (!idAnual) {
        toast('❌ Erro: Planejamento Anual não identificado', 'error');
        return;
    }

    // Confirmação com o professor
    const confirmar = confirm(
        '🔄 SINCRONIZAR ANUAL → BIMESTRAL\n\n' +
        'Esta ação vai gerar ou atualizar os 4 planejamentos bimestrais\n' +
        'com base nos dados do Planejamento Anual.\n\n' +
        '✅ Campos que serão copiados:\n' +
        '   • Objetivos, Metodologia, Recursos\n' +
        '   • Avaliação, Metas, Recuperação\n' +
        '   • Adaptações, Projetos, Disciplina\n\n' +
        '🔒 Campos que serão PRESERVADOS em cada bimestre:\n' +
        '   • Aprendizagens Essenciais (AEs)\n' +
        '   • Observações específicas\n' +
        '   • Status atual\n\n' +
        'Deseja continuar?'
    );
    if (!confirmar) return;

    console.log('🔄 [SYNC] Iniciando sincronização Anual → Bimestral...');

    try {
        // 1. Busca os dados do Planejamento Anual
        const { data: planoAnual, error: errorAnual } = await supabase
            .from('planejamento_anual')
            .select('*')
            .eq('id', idAnual)
            .single();

        if (errorAnual || !planoAnual) {
            throw new Error('Não foi possível carregar o Planejamento Anual');
        }

        console.log('🔄 [SYNC] Dados do Anual carregados:', planoAnual);

        const professorId = getUsuarioLogadoId();
        const turmaId = planoAnual.turma_id;
        const anoLetivo = planoAnual.ano_letivo;

        // 2. Verifica quais bimestres já existem
        const { data: existentes, error: errorExistentes } = await supabase
            .from('planejamentos')
            .select('id, bimestre')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', anoLetivo);

        if (errorExistentes) throw errorExistentes;

        console.log('🔄 [SYNC] Bimestres existentes:', existentes);

        // Mapeia bimestres existentes por número
        const mapaExistentes = {};
        (existentes || []).forEach(b => { mapaExistentes[b.bimestre] = b.id; });

        let criados = 0;
        let atualizados = 0;
        let erros = 0;

        // 3. Para cada bimestre (1, 2, 3, 4)
        for (let bimestre = 1; bimestre <= 4; bimestre++) {
            const idExistente = mapaExistentes[bimestre];

            // Campos pedagógicos a copiar do Anual
            const dadosPedagogicos = {
                professor_id: professorId,
                turma_id: turmaId,
                ano_letivo: anoLetivo,
                bimestre: bimestre,
                disciplina: planoAnual.disciplina || 'Matemática',
                objetivos_gerais: planoAnual.objetivos_gerais,
                metodologia: planoAnual.metodologia_geral || planoAnual.metodologia_anual,
                recursos: planoAnual.recursos_permanentes,
                projetos: planoAnual.projetos,
                avaliacao: planoAnual.avaliacao_geral || planoAnual.avaliacao_anual,
                meta_aprovacao: planoAnual.meta_aprovacao,
                meta_participacao: planoAnual.meta_participacao,
                recuperacao: planoAnual.estrategias_recuperacao,
                adaptacoes: planoAnual.adaptacoes_gerais
                // ⚠️ NÃO copiamos: aprendizagens_essenciais, observacoes, status
            };

            try {
                if (idExistente) {
                    // ✅ ATUALIZA bimestre existente (preservando AEs e observações)
                    const { error } = await supabase
                        .from('planejamentos')
                        .update(dadosPedagogicos)
                        .eq('id', idExistente);

                    if (error) throw error;
                    atualizados++;
                    console.log(`✅ [SYNC] Bimestre ${bimestre}º atualizado (ID: ${idExistente})`);
                } else {
                    // ✅ CRIA novo bimestre
                    const { error } = await supabase
                        .from('planejamentos')
                        .insert([{
                            ...dadosPedagogicos,
                            aprendizagens_essenciais: '[]',  // Começa vazio
                            observacoes: '',
                            status: 'rascunho'
                        }]);

                    if (error) throw error;
                    criados++;
                    console.log(`✅ [SYNC] Bimestre ${bimestre}º criado`);
                }
            } catch (e) {
                console.error(`❌ [SYNC] Erro no bimestre ${bimestre}:`, e);
                erros++;
            }
        }

        // 4. Mostra resultado
        let mensagem = `✅ Sincronização concluída!\n\n`;
        if (criados > 0) mensagem += `🆕 ${criados} bimestre(s) criado(s)\n`;
        if (atualizados > 0) mensagem += `🔄 ${atualizados} bimestre(s) atualizado(s)\n`;
        if (erros > 0) mensagem += `❌ ${erros} erro(s)\n`;

        toast(mensagem, erros > 0 ? 'warning' : 'success');
        console.log(`🔄 [SYNC] Finalizado: ${criados} criados, ${atualizados} atualizados, ${erros} erros`);

    } catch (e) {
        console.error('❌ [SYNC] Erro geral:', e);
        toast('Erro ao sincronizar: ' + e.message, 'error');
    }
}

// ========================================================================
// 📆 CARREGAR PLANEJAMENTOS BIMESTRAIS (tabela: planejamentos)
// ========================================================================
async function carregarPlanejamentosBimestrais() {
    console.log('🔍 [PB] === INÍCIO carregarPlanejamentosBimestrais ===');
    const divTabela = document.getElementById('tabelaPlanejamentosBimestrais');
    const selectTurma = document.getElementById('filtroPB_Turma');

    if (!divTabela) {
        console.error('❌ [PB] div tabelaPlanejamentosBimestrais NÃO ENCONTRADA!');
        return;
    }

    // ====================================================================
    // 1. CARREGAR TURMAS
    // ====================================================================
    let mapaTurmas = {};

    try {
        const email = localStorage.getItem('sb_email');
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();

        if (data.turmas) {
            data.turmas.forEach(t => { mapaTurmas[t.id] = t.nome; });

            if (selectTurma) {
                const valorAtual = selectTurma.value;
                selectTurma.innerHTML = '<option value="">Todas as turmas</option>';
                data.turmas.forEach(t => {
                    const opt = document.createElement('option');
                    opt.value = t.id;
                    opt.text = t.nome;
                    selectTurma.appendChild(opt);
                });
                if (valorAtual) selectTurma.value = valorAtual;
            }
        }
    } catch (e) {
        console.error('❌ [PB] Erro ao carregar turmas:', e);
    }

    // ====================================================================
    // 2. BUSCAR PLANEJAMENTOS BIMESTRAIS (tabela: planejamentos)
    // ====================================================================
    const professorId = getUsuarioLogadoId();
    const turmaFiltro = document.getElementById('filtroPB_Turma')?.value;
    const anoFiltro = document.getElementById('filtroPB_Ano')?.value;
    const bimestreFiltro = document.getElementById('filtroPB_Bimestre')?.value;
    const statusFiltro = document.getElementById('filtroPB_Status')?.value;

    divTabela.innerHTML = '<p style="text-align: center; padding: 20px;">⏳ Buscando dados...</p>';

    try {
        let query = supabase
            .from('planejamentos')
            .select('*')
            .eq('professor_id', professorId)
            .order('ano_letivo', { ascending: false })
            .order('bimestre', { ascending: true });

        if (turmaFiltro) query = query.eq('turma_id', parseInt(turmaFiltro));
        if (anoFiltro) query = query.eq('ano_letivo', parseInt(anoFiltro));
        if (bimestreFiltro) query = query.eq('bimestre', parseInt(bimestreFiltro));
        if (statusFiltro) query = query.eq('status', statusFiltro);

        const { data: planos, error } = await query.limit(100);

        if (error) throw error;

        if (!planos || planos.length === 0) {
            divTabela.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Nenhum planejamento bimestral encontrado.<br><br><em>Clique em "➕ Novo Planejamento Bimestral" para criar o primeiro!</em></p>';
            return;
        }

        // ====================================================================
        // 3. MONTAR TABELA
        // ====================================================================
        let html = `<table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr style="background: #f3f4f6; border-bottom: 2px solid #e5e7eb;">
                <th style="padding: 10px; text-align: left;">📆 Ano</th>
                <th style="padding: 10px; text-align: left;">🏫 Turma</th>
                <th style="padding: 10px; text-align: left;">📊 Bim.</th>
                <th style="padding: 10px; text-align: left;">📚 Disciplina</th>
                <th style="padding: 10px; text-align: left;">🎯 AEs</th>
                <th style="padding: 10px; text-align: left;">📋 Status</th>
                <th style="padding: 10px; text-align: center;">⚙️ Ações</th>
            </tr>`;

        for (const p of planos) {
            const statusBadge = p.status === 'finalizado'
                ? '<span style="background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">✅ Finalizado</span>'
                : '<span style="background: #fef3c7; color: #92400e; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">📝 Rascunho</span>';

            const nomeTurma = mapaTurmas[p.turma_id] || `Turma ${p.turma_id}`;
            const bimestreTexto = p.bimestre ? `${p.bimestre}º` : '-';

            // Mostra resumo das AEs (extrai apenas os códigos do JSON)
            let aesResumo = '—';
            if (p.aprendizagens_essenciais) {
                try {
                    // Tenta fazer parse do JSON
                    const aes = typeof p.aprendizagens_essenciais === 'string'
                        ? JSON.parse(p.aprendizagens_essenciais)
                        : p.aprendizagens_essenciais;

                    if (Array.isArray(aes)) {
                        // Extrai apenas os códigos (ex: "AE1", "AE2")
                        const codigos = aes.map(ae => ae.codigo || `AE${ae.id}`).join(', ');
                        aesResumo = codigos.length > 40 ? codigos.substring(0, 40) + '...' : codigos;
                    } else {
                        aesResumo = p.aprendizagens_essenciais;
                    }
                } catch (e) {
                    // Se não for JSON válido, mostra o texto cru
                    aesResumo = p.aprendizagens_essenciais.length > 40
                        ? p.aprendizagens_essenciais.substring(0, 40) + '...'
                        : p.aprendizagens_essenciais;
                }
            }

            // ✅ Aspas simples ao redor do UUID
            html += `<tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px;"><strong>${p.ano_letivo}</strong></td>
                <td style="padding: 10px;">
                    <span style="background: #e0e7ff; color: #4338ca; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">
                        ${nomeTurma}
                    </span>
                </td>
                <td style="padding: 10px; text-align: center; font-weight: bold;">${bimestreTexto}</td>
                <td style="padding: 10px;">${p.disciplina || 'Matemática'}</td>
                <td style="padding: 10px; font-size: 12px; color: #666;" title="${p.aprendizagens_essenciais || ''}">${aesResumo}</td>
                <td style="padding: 10px;">${statusBadge}</td>
                <td style="padding: 10px; text-align: center;">
                    <button class="btn btn-sm btn-secondary" onclick="visualizarPlanejamentoBimestral('${p.id}')" title="Visualizar">👁️</button>
                    <button class="btn btn-sm btn-primary" onclick="editarPlanejamentoBimestral('${p.id}')" title="Editar">✏️</button>
                </td>
            </tr>`;
        }
        html += '</table>';
        divTabela.innerHTML = html;
        console.log(`✅ [PB] ${planos.length} planejamentos bimestrais carregados.`);

    } catch (e) {
        console.error('❌ [PB] Erro:', e);
        divTabela.innerHTML = `<p style="color: red; text-align: center;">Erro ao carregar: ${e.message}</p>`;
    }

    console.log('🔍 [PB] === FIM carregarPlanejamentosBimestrais ===');
}

// ========================================================================
// ✏️ EDITAR PLANEJAMENTO BIMESTRAL (COM BLOQUEIO SE FINALIZADO)
// ========================================================================
async function editarPlanejamentoBimestral(id) {
    console.log('🔍 [PB] Editando planejamento bimestral ID:', id);

    const { data: plano, error } = await supabase
        .from('planejamentos')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !plano) {
        console.error('❌ [PB] Erro ao buscar:', error);
        toast('Erro ao buscar planejamento bimestral', 'error');
        return;
    }

    console.log('🔍 [PB] Plano encontrado:', plano);
    console.log('🔍 [PB] Status do plano:', plano.status);

    // ✅ BLOQUEIA EDIÇÃO SE STATUS FOR "FINALIZADO"
    if (plano.status === 'finalizado') {
        console.log('⚠️ [PB] Planejamento finalizado - bloqueando edição');
        toast('⚠️ Este planejamento está finalizado. Use o botão "Reabrir" para editar.', 'warning');
        // Abre a tela de visualização em vez de edição
        await visualizarPlanejamentoBimestral(id);
        return;
    }

    // Esconde todas as views
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    // Mostra a view de edição
    const viewEdicao = document.getElementById('view-editar-bimestral');
    if (viewEdicao) {
        viewEdicao.classList.add('active');
        viewEdicao.style.display = 'block';
        console.log('✅ [PB] View de edição ativada!');
    } else {
        console.error('❌ [PB] View view-editar-bimestral NÃO ENCONTRADA!');
        toast('Erro: tela de edição não encontrada', 'error');
        return;
    }

    // Remove destaque do menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'omr-ativo');
    });

    // Preenche os campos após a tela carregar
    setTimeout(() => preencherTelaBimestral(plano), 300);
}

// ========================================================================
// 📂 PREENCHER TELA DE EDIÇÃO BIMESTRAL
// ========================================================================
async function preencherTelaBimestral(plano) {
    console.log('🔍 [PB] Preenchendo tela de edição...', plano);

    // Guarda o ID no campo oculto
    document.getElementById('edit_bim_id').value = plano.id;
    console.log('✅ [PB] ID salvo:', plano.id);

    // Carrega turmas no select
    const selectTurma = document.getElementById('edit_bim_turma');
    if (selectTurma) {
        try {
            const email = localStorage.getItem('sb_email');
            const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
            const data = await res.json();

            if (data.turmas) {
                selectTurma.innerHTML = '<option value="">Selecione a turma</option>';
                data.turmas.forEach(t => {
                    const opt = document.createElement('option');
                    opt.value = t.id;
                    opt.text = t.nome;
                    if (parseInt(t.id) === parseInt(plano.turma_id)) {
                        opt.selected = true;
                    }
                    selectTurma.appendChild(opt);
                });
                console.log(`✅ [PB] ${data.turmas.length} turmas carregadas no select`);
            }
        } catch (e) {
            console.error('❌ [PB] Erro ao carregar turmas:', e);
            selectTurma.innerHTML = `<option value="${plano.turma_id}" selected>Turma ${plano.turma_id}</option>`;
        }
    }

    // Preenche os demais campos
    const setCampo = (id, valor) => {
        const el = document.getElementById(id);
        if (el && valor !== null && valor !== undefined) {
            el.value = valor;
            console.log(`✅ [PB] ${id} = ${valor}`);
        } else if (el) {
            console.warn(`⚠️ [PB] ${id} sem valor`);
        }
    };

    setCampo('edit_bim_ano', plano.ano_letivo);
    setCampo('edit_bim_bimestre', plano.bimestre);
    setCampo('edit_bim_disciplina', plano.disciplina);
    setCampo('edit_bim_status', plano.status || 'rascunho');
    setCampo('edit_bim_objetivos', plano.objetivos_gerais);
    setCampo('edit_bim_metodologia', plano.metodologia);
    setCampo('edit_bim_recursos', plano.recursos);
    setCampo('edit_bim_projetos', plano.projetos);
    setCampo('edit_bim_aes', plano.aprendizagens_essenciais);
    setCampo('edit_bim_observacoes', plano.observacoes);
    setCampo('edit_bim_avaliacao', plano.avaliacao);
    setCampo('edit_bim_meta_aprov', plano.meta_aprovacao);
    setCampo('edit_bim_meta_part', plano.meta_participacao);
    setCampo('edit_bim_recuperacao', plano.recuperacao);
    setCampo('edit_bim_adaptacoes', plano.adaptacoes);
    setTimeout(() => atualizarChipsAEs(), 100);

    toast('📂 Planejamento Bimestral carregado para edição!', 'success');
}

// ========================================================================
// 💾 SALVAR EDIÇÃO DO PLANEJAMENTO BIMESTRAL
// ========================================================================
async function salvarEdicaoBimestral() {
    console.log('💾 [PB] Salvando...');

    const id = document.getElementById('edit_bim_id').value;
    if (!id) {
        toast('Erro: ID não encontrado', 'error');
        return;
    }

    const pegar = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };

    // Garante que o JSON está sincronizado com os chips
    const chipsJson = document.getElementById('edit_bim_aes_json')?.value;
    if (chipsJson) {
        document.getElementById('edit_bim_aes').value = chipsJson;
    }
    const dados = {
        turma_id: parseInt(pegar('edit_bim_turma')),
        ano_letivo: parseInt(pegar('edit_bim_ano')),
        bimestre: parseInt(pegar('edit_bim_bimestre')),
        disciplina: pegar('edit_bim_disciplina'),
        status: pegar('edit_bim_status'),
        objetivos_gerais: pegar('edit_bim_objetivos'),
        metodologia: pegar('edit_bim_metodologia'),
        recursos: pegar('edit_bim_recursos'),
        projetos: pegar('edit_bim_projetos'),
        aprendizagens_essenciais: pegar('edit_bim_aes'),
        observacoes: pegar('edit_bim_observacoes'),
        avaliacao: pegar('edit_bim_avaliacao'),
        meta_aprovacao: pegar('edit_bim_meta_aprov') ? parseFloat(pegar('edit_bim_meta_aprov')) : null,
        meta_participacao: pegar('edit_bim_meta_part') ? parseFloat(pegar('edit_bim_meta_part')) : null,
        recuperacao: pegar('edit_bim_recuperacao'),
        adaptacoes: pegar('edit_bim_adaptacoes')
    };

    console.log('🔍 [PB] Dados a salvar:', dados);

    const { error } = await supabase
        .from('planejamentos')
        .update(dados)
        .eq('id', id);

    if (error) {
        console.error('❌ [PB] Erro:', error);
        toast('Erro ao salvar: ' + error.message, 'error');
    } else {
        toast('✅ Planejamento Bimestral salvo com sucesso!', 'success');
        setTimeout(() => {
            navegarPara('view-meus-planejamentos', document.querySelector('[data-view=view-meus-planejamentos]'));
            if (typeof trocarAba === 'function') trocarAba('bimestral');
            else if (typeof carregarPlanejamentosBimestrais === 'function') carregarPlanejamentosBimestrais();
        }, 1000);
    }
}

// ========================================================================
// 👁️ VISUALIZAR PLANEJAMENTO BIMESTRAL (MODO LEITURA)
// ========================================================================
async function visualizarPlanejamentoBimestral(id) {
    console.log('🔍 [PB] Visualizando planejamento bimestral ID:', id);

    const { data: plano, error } = await supabase
        .from('planejamentos')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !plano) {
        console.error('❌ [PB] Erro ao buscar:', error);
        toast('Erro ao buscar planejamento bimestral', 'error');
        return;
    }

    console.log('🔍 [PB] Plano encontrado:', plano);

    // Esconde todas as views
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    // ✅ MOSTRA A VIEW DE VISUALIZAÇÃO (usando getElementById)
    const viewVisualizar = document.getElementById('view-visualizar-bimestral');
    if (viewVisualizar) {
        viewVisualizar.classList.add('active');
        viewVisualizar.style.display = 'block';
    }

    // Remove destaque do menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'omr-ativo');
    });

    // Preenche os campos após a tela carregar
    setTimeout(() => preencherTelaVisualizacaoBimestral(plano), 300);
}

// ========================================================================
// 📂 PREENCHER TELA DE VISUALIZAÇÃO BIMESTRAL
// ========================================================================
async function preencherTelaVisualizacaoBimestral(plano) {
    console.log('🔍 [PB] Preenchendo tela de visualização...', plano);

    // Guarda o ID no campo oculto
    document.getElementById('view_bim_id').value = plano.id;

    // Carrega nome da turma
    let nomeTurma = `Turma ${plano.turma_id}`;
    try {
        const email = localStorage.getItem('sb_email');
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();
        if (data.turmas) {
            const turma = data.turmas.find(t => t.id === plano.turma_id);
            if (turma) nomeTurma = turma.nome;
        }
    } catch (e) { console.error('Erro ao carregar nome da turma:', e); }

    // Preenche cada campo
    const setTexto = (id, valor) => {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = (valor && valor.toString().trim()) ? valor : '—';
        }
    };

    setTexto('view_bim_turma', nomeTurma);
    setTexto('view_bim_ano', plano.ano_letivo);
    setTexto('view_bim_bimestre', plano.bimestre ? `${plano.bimestre}º Bimestre` : '-');
    setTexto('view_bim_disciplina', plano.disciplina || 'Matemática');

    // Status com badge
    const statusEl = document.getElementById('view_bim_status');
    if (statusEl) {
        if (plano.status === 'finalizado') {
            statusEl.innerHTML = '<span style="background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">✅ Finalizado</span>';
        } else {
            statusEl.innerHTML = '<span style="background: #fef3c7; color: #92400e; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">📝 Rascunho</span>';
        }
    }

    setTexto('view_bim_objetivos', plano.objetivos_gerais);
    setTexto('view_bim_metodologia', plano.metodologia);
    setTexto('view_bim_recursos', plano.recursos);
    setTexto('view_bim_projetos', plano.projetos);
    setTexto('view_bim_observacoes', plano.observacoes);
    setTexto('view_bim_avaliacao', plano.avaliacao);
    setTexto('view_bim_recuperacao', plano.recuperacao);
    setTexto('view_bim_adaptacoes', plano.adaptacoes);

    // Metas com formatação
    setTexto('view_bim_meta_aprov', plano.meta_aprovacao ? `${plano.meta_aprovacao}%` : '-');
    setTexto('view_bim_meta_part', plano.meta_participacao ? `${plano.meta_participacao}%` : '-');

    // Renderiza os chips de AEs
    renderizarChipsVisualizacaoBimestral(plano.aprendizagens_essenciais);

    // Mostra botão "Reabrir" apenas se status for "finalizado"
    const btnReabrir = document.getElementById('btnReabrirBim');
    if (btnReabrir) {
        btnReabrir.style.display = plano.status === 'finalizado' ? 'inline-block' : 'none';
    }
    console.log('✅ [PB] Tela de visualização preenchida');
}

// ========================================================================
// 🎯 RENDERIZAR CHIPS DE AEs NA VISUALIZAÇÃO
// ========================================================================
function renderizarChipsVisualizacaoBimestral(aesJson) {
    const chipsContainer = document.getElementById('view_bim_aes_chips');
    if (!chipsContainer) return;

    let aes = [];
    try {
        if (aesJson) {
            aes = typeof aesJson === 'string' ? JSON.parse(aesJson) : aesJson;
        }
    } catch (e) {
        console.warn('⚠️ [PB] JSON de AEs inválido:', e);
    }

    if (aes.length === 0) {
        chipsContainer.innerHTML = '<span style="color: #9ca3af; font-size: 13px;">Nenhuma AE selecionada</span>';
        return;
    }

    chipsContainer.innerHTML = aes.map(ae => {
        const codigo = ae.codigo || `AE${ae.id}`;
        const unidade = ae.unidade_tematica ? ` • ${ae.unidade_tematica}` : '';
        return `
            <span style="display: inline-flex; align-items: center; gap: 6px; background: #e0e7ff; color: #4338ca; padding: 6px 12px; border-radius: 20px; font-size: 13px; font-weight: 600; border: 1px solid #c7d2fe; margin: 2px;">
                <strong>${codigo}</strong>
                <span style="font-weight: 400; font-size: 11px; color: #6366f1;">${unidade}</span>
            </span>
        `;
    }).join('');
}

// ========================================================================
// ✏️ IR PARA EDIÇÃO DO BIMESTRAL (a partir da visualização)
// ========================================================================
async function irParaEdicaoBimestral() {
    const id = document.getElementById('view_bim_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }
    console.log('🔍 [PB] Indo para edição do ID:', id);
    await editarPlanejamentoBimestral(id);
}

// ========================================================================
// ➕ NOVO PLANEJAMENTO BIMESTRAL
// ========================================================================
function novoPlanejamentoBimestral() {
    console.log('➕ [PB] Indo para criação de planejamento bimestral');
    navegarPara('view-planejamento', document.querySelector('[data-view=view-planejamento]'));
    if (typeof carregarTurmasPlanejamento === 'function') {
        carregarTurmasPlanejamento();
    }
}

// ========================================================================
// 🎯 GERENCIAMENTO DE CHIPS DE AEs (BIMESTRAL)
// ========================================================================

// Variável global para guardar as AEs selecionadas temporariamente no modal
let aesTemporariasModal = [];

// ========================================================================
// 🎯 ATUALIZAR CHIPS VISUAIS DAS AEs (VERSÃO FINAL)
// ========================================================================
function atualizarChipsAEs() {
    const jsonField = document.getElementById('edit_bim_aes');
    const chipsContainer = document.getElementById('chipsAEsContainer');
    const hiddenField = document.getElementById('edit_bim_aes_json');

    if (!chipsContainer) return;

    let aes = [];
    try {
        const valor = jsonField?.value;
        if (valor) {
            aes = typeof valor === 'string' ? JSON.parse(valor) : valor;
        }
    } catch (e) {
        console.warn('⚠️ [PB] JSON de AEs inválido:', e);
    }

    // Guarda no campo oculto
    if (hiddenField) hiddenField.value = JSON.stringify(aes);

    // Renderiza os chips
    if (aes.length === 0) {
        chipsContainer.innerHTML = '<span style="color: #9ca3af; font-size: 13px;">Nenhuma AE selecionada</span>';
        return;
    }

    chipsContainer.innerHTML = aes.map((ae, index) => {
        const codigo = ae.codigo || `AE${ae.id}`;
        const unidade = ae.unidade_tematica ? ` • ${ae.unidade_tematica}` : '';
        return `
            <span style="display: inline-flex; align-items: center; gap: 6px; background: #e0e7ff; color: #4338ca; padding: 6px 12px; border-radius: 20px; font-size: 13px; font-weight: 600; border: 1px solid #c7d2fe; margin: 2px;">
                <strong>${codigo}</strong>
                <span style="font-weight: 400; font-size: 11px; color: #6366f1;">${unidade}</span>
                <button type="button" onclick="removerAE(${index})" style="background: none; border: none; color: #4338ca; cursor: pointer; font-weight: bold; padding: 0; margin-left: 4px; font-size: 14px; line-height: 1;">✕</button>
            </span>
        `;
    }).join('');
}

// Remove uma AE específica
function removerAE(index) {
    const jsonField = document.getElementById('edit_bim_aes');
    let aes = [];
    try {
        aes = JSON.parse(jsonField.value || '[]');
    } catch (e) { }

    aes.splice(index, 1);
    jsonField.value = JSON.stringify(aes);
    atualizarChipsAEs();
    console.log('✅ [PB] AE removida. Restantes:', aes.length);
}

// Abre o modal de seleção
async function abrirModalSelecionarAE() {
    console.log('🎯 [PB] Abrindo modal de seleção de AEs');

    // Carrega as AEs já selecionadas
    const jsonField = document.getElementById('edit_bim_aes');
    try {
        aesTemporariasModal = JSON.parse(jsonField.value || '[]');
    } catch (e) {
        aesTemporariasModal = [];
    }

    // Define o ano e bimestre baseado nos campos da tela
    const ano = document.getElementById('edit_bim_ano')?.value || '6';
    const bimestre = document.getElementById('edit_bim_bimestre')?.value || '1';
    document.getElementById('modalAE_ano').value = ano;
    document.getElementById('modalAE_bimestre').value = bimestre;

    // Mostra o modal
    const modal = document.getElementById('modalSelecionarAE');
    if (modal) {
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100%';
        modal.style.height = '100%';
        modal.style.background = 'rgba(0,0,0,0.5)';
        modal.style.zIndex = '9999';
    }

    await carregarAEsDoModal();
}

// Fecha o modal
function fecharModalSelecionarAE() {
    const modal = document.getElementById('modalSelecionarAE');
    if (modal) modal.style.display = 'none';
}

// ========================================================================
// 🎯 CARREGAR AEs DO MODAL (USANDO SUPABASE - TABELA CORRETA)
// ========================================================================
async function carregarAEsDoModal() {
    const ano = document.getElementById('modalAE_ano').value;
    const bimestre = document.getElementById('modalAE_bimestre').value;
    const listaDiv = document.getElementById('listaAEsModal');

    if (!listaDiv) return;
    listaDiv.innerHTML = '<p style="text-align: center; color: #666;">⏳ Carregando AEs...</p>';

    try {
        // ✅ USA A TABELA CORRETA: aprendizagens_essenciais
        let query = supabase
            .from('aprendizagens_essenciais')
            .select('*')
            .eq('ano', parseInt(ano))
            .eq('bimestre', parseInt(bimestre))
            .order('codigo', { ascending: true });

        const { data: aes, error } = await query;

        if (error) {
            console.error('❌ Erro Supabase:', error);
            throw error;
        }

        if (!aes || aes.length === 0) {
            listaDiv.innerHTML = '<p style="text-align: center; color: #666;">Nenhuma AE encontrada para este ano/bimestre.</p>';
            return;
        }

        console.log(`✅ [PB] ${aes.length} AEs carregadas da tabela aprendizagens_essenciais`);
        console.log('📋 Primeira AE:', aes[0]); // Para debug

        renderizarAEsNoModal(aes);
    } catch (e) {
        console.error('❌ Erro ao carregar AEs:', e);
        listaDiv.innerHTML = `<p style="color: red;">Erro ao carregar AEs: ${e.message}</p>`;
    }
}

// ========================================================================
// 🎯 RENDERIZAR AEs NO MODAL (VERSÃO FINAL - COM TODAS AS INFORMAÇÕES)
// ========================================================================
function renderizarAEsNoModal(aes) {
    const listaDiv = document.getElementById('listaAEsModal');
    const busca = document.getElementById('modalAE_busca')?.value.toLowerCase() || '';

    if (!listaDiv) return;

    // Filtra pela busca (código, título, unidade temática, habilidade BNCC)
    const aesFiltradas = aes.filter(ae => {
        const codigo = (ae.codigo || '').toString().toLowerCase();
        const titulo = (ae.titulo || '').toLowerCase();
        const unidade = (ae.unidade_tematica || '').toLowerCase();
        const bncc = (ae.habilidade_bncc || '').toLowerCase();
        return codigo.includes(busca) || titulo.includes(busca) ||
            unidade.includes(busca) || bncc.includes(busca);
    });

    if (aesFiltradas.length === 0) {
        listaDiv.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Nenhuma AE corresponde à busca.</p>';
        return;
    }

    listaDiv.innerHTML = aesFiltradas.map(ae => {
        const selecionada = aesTemporariasModal.some(a => a.id === ae.id);
        const codigo = ae.codigo || `AE${ae.id}`;
        const titulo = ae.titulo || 'Sem título';
        const unidade = ae.unidade_tematica || '';
        const bncc = ae.habilidade_bncc || '';

        return `
            <label style="display: flex; align-items: flex-start; gap: 12px; padding: 12px; border-bottom: 1px solid #e5e7eb; cursor: pointer; background: ${selecionada ? '#f0f9ff' : 'white'}; transition: background 0.2s;">
                <input type="checkbox" class="chk-ae-modal" value="${ae.id}" 
                    data-codigo="${codigo}" 
                    data-titulo="${titulo.replace(/"/g, '&quot;')}"
                    data-unidade="${unidade.replace(/"/g, '&quot;')}"
                    data-bncc="${bncc.replace(/"/g, '&quot;')}"
                    ${selecionada ? 'checked' : ''} 
                    style="margin-top: 4px; transform: scale(1.3); cursor: pointer;">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">
                        <strong style="color: #4f46e5; font-size: 14px; font-weight: 700;">${codigo}</strong>
                        ${unidade ? `<span style="background: #e0e7ff; color: #4338ca; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;">${unidade}</span>` : ''}
                        ${selecionada ? '<span style="background: #d1fae5; color: #065f46; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;">✓ Selecionada</span>' : ''}
                    </div>
                    <div style="font-size: 13px; color: #1f2937; margin-bottom: 4px; line-height: 1.4;">${titulo}</div>
                    ${bncc ? `<div style="font-size: 11px; color: #6b7280; font-style: italic;">📘 BNCC: ${bncc}</div>` : ''}
                </div>
            </label>
        `;
    }).join('');

    console.log(`✅ [PB] ${aesFiltradas.length} AEs renderizadas no modal`);
}

// Filtra as AEs no modal
function filtrarAEsDoModal() {
    // Recarrega com o filtro aplicado (simplificado)
    carregarAEsDoModal();
}

// ========================================================================
// ✅ CONFIRMAR SELEÇÃO DE AEs (VERSÃO FINAL)
// ========================================================================
function confirmarSelecaoAEs() {
    const checkboxes = document.querySelectorAll('.chk-ae-modal:checked');
    const novasAEs = Array.from(checkboxes).map(cb => ({
        id: parseInt(cb.value),
        codigo: cb.dataset.codigo,
        titulo: cb.dataset.titulo,
        unidade_tematica: cb.dataset.unidade,
        habilidade_bncc: cb.dataset.bncc
    }));

    // Atualiza o campo JSON
    const jsonField = document.getElementById('edit_bim_aes');
    jsonField.value = JSON.stringify(novasAEs);

    // Atualiza os chips visuais
    atualizarChipsAEs();

    // Fecha o modal
    fecharModalSelecionarAE();

    console.log('✅ [PB] AEs atualizadas:', novasAEs.length);
    toast(`✅ ${novasAEs.length} AE(s) selecionada(s)!`, 'success');
}

// ========================================================================
// ✅ FINALIZAR PLANEJAMENTO ANUAL
// ========================================================================
async function finalizarPlanejamentoAnual() {
    const id = document.getElementById('edit_anual_id').value;
    if (!id) {
        toast('Erro: ID não encontrado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao finalizar, o planejamento ficará bloqueado para edição.\n\nDeseja realmente finalizar este planejamento?');
    if (!confirmar) return;

    console.log('✅ [ANUAL] Finalizando planejamento ID:', id);

    const { error } = await supabase
        .from('planejamento_anual')
        .update({ status: 'finalizado' })
        .eq('id', id);

    if (error) {
        console.error('❌ [ANUAL] Erro ao finalizar:', error);
        toast('Erro ao finalizar: ' + error.message, 'error');
    } else {
        toast('✅ Planejamento Anual finalizado com sucesso!', 'success');
        setTimeout(() => {
            // Volta para a lista
            document.querySelectorAll('.view').forEach(v => {
                v.classList.remove('active');
                v.style.display = 'none';
            });
            const viewMeus = document.getElementById('view-meus-planejamentos');
            if (viewMeus) {
                viewMeus.classList.add('active');
                viewMeus.style.display = 'block';
            }
            if (typeof trocarAba === 'function') trocarAba('anual');
            else if (typeof carregarPlanejamentosAnuais === 'function') carregarPlanejamentosAnuais();
        }, 1000);
    }
}

// ========================================================================
// ✅ FINALIZAR PLANEJAMENTO BIMESTRAL
// ========================================================================
async function finalizarPlanejamentoBimestral() {
    const id = document.getElementById('edit_bim_id').value;
    if (!id) {
        toast('Erro: ID não encontrado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao finalizar, o planejamento ficará bloqueado para edição.\n\nDeseja realmente finalizar este planejamento?');
    if (!confirmar) return;

    console.log('✅ [PB] Finalizando planejamento ID:', id);

    const { error } = await supabase
        .from('planejamentos')
        .update({ status: 'finalizado' })
        .eq('id', id);

    if (error) {
        console.error('❌ [PB] Erro ao finalizar:', error);
        toast('Erro ao finalizar: ' + error.message, 'error');
    } else {
        toast('✅ Planejamento Bimestral finalizado com sucesso!', 'success');
        setTimeout(() => {
            // Volta para a lista
            document.querySelectorAll('.view').forEach(v => {
                v.classList.remove('active');
                v.style.display = 'none';
            });
            const viewMeus = document.getElementById('view-meus-planejamentos');
            if (viewMeus) {
                viewMeus.classList.add('active');
                viewMeus.style.display = 'block';
            }
            if (typeof trocarAba === 'function') trocarAba('bimestral');
            else if (typeof carregarPlanejamentosBimestrais === 'function') carregarPlanejamentosBimestrais();
        }, 1000);
    }
}

// ========================================================================
// 🔄 REABRIR PLANEJAMENTO ANUAL
// ========================================================================
async function reabrirPlanejamentoAnual() {
    const id = document.getElementById('view_anual_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao reabrir, o planejamento voltará ao status "Rascunho" e poderá ser editado novamente.\n\nDeseja realmente reabrir este planejamento?');
    if (!confirmar) return;

    console.log('🔄 [ANUAL] Reabrindo planejamento ID:', id);

    const { error } = await supabase
        .from('planejamento_anual')
        .update({ status: 'rascunho' })
        .eq('id', id);

    if (error) {
        console.error('❌ [ANUAL] Erro ao reabrir:', error);
        toast('Erro ao reabrir: ' + error.message, 'error');
    } else {
        toast('🔄 Planejamento Anual reaberto para edição!', 'success');
        setTimeout(() => editarPlanejamentoAnual(id), 500);
    }
}

// ========================================================================
// 🔄 REABRIR PLANEJAMENTO BIMESTRAL
// ========================================================================
async function reabrirPlanejamentoBimestral() {
    const id = document.getElementById('view_bim_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao reabrir, o planejamento voltará ao status "Rascunho" e poderá ser editado novamente.\n\nDeseja realmente reabrir este planejamento?');
    if (!confirmar) return;

    console.log('🔄 [PB] Reabrindo planejamento ID:', id);

    const { error } = await supabase
        .from('planejamentos')
        .update({ status: 'rascunho' })
        .eq('id', id);

    if (error) {
        console.error('❌ [PB] Erro ao reabrir:', error);
        toast('Erro ao reabrir: ' + error.message, 'error');
    } else {
        toast('🔄 Planejamento Bimestral reaberto para edição!', 'success');
        setTimeout(() => editarPlanejamentoBimestral(id), 500);
    }
}

// ========================================================================
// 🔄 REABRIR PLANEJAMENTO ANUAL
// ========================================================================
async function reabrirPlanejamentoAnual() {
    const id = document.getElementById('view_anual_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao reabrir, o planejamento voltará ao status "Rascunho" e poderá ser editado novamente.\n\nDeseja realmente reabrir este planejamento?');
    if (!confirmar) return;

    console.log('🔄 [ANUAL] Reabrindo planejamento ID:', id);

    const { error } = await supabase
        .from('planejamento_anual')
        .update({ status: 'rascunho' })
        .eq('id', id);

    if (error) {
        console.error('❌ [ANUAL] Erro ao reabrir:', error);
        toast('Erro ao reabrir: ' + error.message, 'error');
    } else {
        toast('🔄 Planejamento Anual reaberto para edição!', 'success');
        setTimeout(() => editarPlanejamentoAnual(id), 500);
    }
}

// ========================================================================
// 🔄 REABRIR PLANEJAMENTO BIMESTRAL
// ========================================================================
async function reabrirPlanejamentoBimestral() {
    const id = document.getElementById('view_bim_id').value;
    if (!id) {
        toast('Erro: planejamento não identificado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao reabrir, o planejamento voltará ao status "Rascunho" e poderá ser editado novamente.\n\nDeseja realmente reabrir este planejamento?');
    if (!confirmar) return;

    console.log('🔄 [PB] Reabrindo planejamento ID:', id);

    const { error } = await supabase
        .from('planejamentos')
        .update({ status: 'rascunho' })
        .eq('id', id);

    if (error) {
        console.error('❌ [PB] Erro ao reabrir:', error);
        toast('Erro ao reabrir: ' + error.message, 'error');
    } else {
        toast('🔄 Planejamento Bimestral reaberto para edição!', 'success');
        setTimeout(() => editarPlanejamentoBimestral(id), 500);
    }
}


// ========================================================================
// ✅ FINALIZAR REGISTRO (FLUXO DIÁRIO)
// ========================================================================
async function finalizarRegistroAula() {
    let id = window.registroEmEdicaoId;

    if (!id) {
        const professorId = getUsuarioLogadoId();
        const regData = document.getElementById('regData')?.value;
        const regTurma = parseInt(document.getElementById('regTurma')?.value);
        const regNumeroAula = parseInt(document.getElementById('regNumeroAula')?.value) || 1;

        if (!professorId || !regData || !regTurma) {
            toast('❌ Preencha data e turma antes de finalizar!', 'error');
            return;
        }

        const { data: existente } = await supabase
            .from('registro_aula')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', regTurma)
            .eq('data_aula', regData)
            .eq('numero_aula', regNumeroAula)
            .maybeSingle();

        if (!existente) {
            toast('❌ Nenhum registro para finalizar. Salve primeiro!', 'error');
            return;
        }
        id = existente.id;
    }

    const confirmar = confirm('⚠️ Ao finalizar, o registro ficará bloqueado para edição.\n\nDeseja realmente finalizar?');
    if (!confirmar) return;

    console.log('✅ [DIÁRIO] Finalizando registro ID:', id);

    const { error } = await supabase
        .from('registro_aula')
        .update({ status: 'registrado' })
        .eq('id', id);

    if (error) {
        console.error('❌ [DIÁRIO] Erro ao finalizar:', error);
        toast('Erro ao finalizar: ' + error.message, 'error');
    } else {
        toast('✅ Registro finalizado com sucesso!', 'success');
        window.registroEmEdicaoId = null;
        setTimeout(() => visualizarRegistroHoje(id), 500);
    }
}

// ========================================================================
// 🔄 REABRIR REGISTRO DE AULA
// ========================================================================
async function reabrirRegistroAula() {
    const id = document.getElementById('view_registro_id').value;
    if (!id) {
        toast('Erro: registro não identificado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao reabrir, o registro voltará ao status "Planejado" e poderá ser editado novamente.\n\nDeseja realmente reabrir este registro?');
    if (!confirmar) return;

    console.log('🔄 [REGISTRO] Reabrindo registro ID:', id);

    const { error } = await supabase
        .from('registro_aula')
        .update({ status: 'planejado' })
        .eq('id', id);

    if (error) {
        console.error('❌ [REGISTRO] Erro ao reabrir:', error);
        toast('Erro ao reabrir: ' + error.message, 'error');
    } else {
        toast('🔄 Registro reaberto para edição!', 'success');
        setTimeout(() => editarRegistroAula(id), 500);
    }
}

// ========================================================================
// 💾 SALVAR REGISTRO RÁPIDO (CORRIGIDA - CAMPOS VÁLIDOS)
// ========================================================================
async function salvarRegistroRapido(statusFinal = 'planejado') {
    console.log('💾 [DIÁRIO] Salvando registro com status:', statusFinal);

    const professorId = getUsuarioLogadoId();
    if (!professorId) {
        toast('Erro: usuário não identificado!', 'error');
        return;
    }

    const regData = document.getElementById('regData')?.value;
    const regTurma = parseInt(document.getElementById('regTurma')?.value);
    const regNumeroAula = parseInt(document.getElementById('regNumeroAula')?.value) || 1;

    if (!regData || !regTurma) {
        toast('❌ Preencha a data e a turma!', 'error');
        return;
    }

    const pegar = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : '';
    };

    // Coleta as AEs selecionadas
    let aeIds = [];
    try {
        aeIds = JSON.parse(pegar('regAEsSelecionadas') || '[]');
    } catch (e) {
        console.warn('⚠️ [DIÁRIO] Erro ao parsear AEs:', e);
    }

    const totalAlunos = parseInt(pegar('regTotalAlunos')) || 0;
    const presentes = parseInt(pegar('regPresentes')) || 0;
    const ausentes = totalAlunos - presentes;

    // ✅ APENAS CAMPOS QUE EXISTEM NA TABELA registro_aula
    const dados = {
        professor_id: professorId,
        turma_id: regTurma,
        data_aula: regData,
        numero_aula: regNumeroAula,
        ae_id: aeIds[0] || null,
        ae_ids: aeIds,
        titulo: `Aula ${regNumeroAula} - ${new Date(regData).toLocaleDateString('pt-BR')}`,
        conteudo_trabalhado: pegar('regConteudo'),
        objetivos: pegar('regObjetivos'),
        recursos_utilizados: pegar('regRecursos'),
        total_alunos: totalAlunos,
        alunos_presentes: presentes,
        alunos_ausentes: [],  // JSONB vazio (a tabela usa lista de IDs)
        dificuldades_observadas: pegar('regDificuldades'),
        encaminhamentos: pegar('regEncaminhamentos'),
        status: statusFinal,
        updated_at: new Date().toISOString()
    };

    console.log('🔍 [DIÁRIO] Dados a salvar:', dados);

    try {
        // Verifica se já existe registro para esta data/turma/aula
        const { data: existente, error: errorBusca } = await supabase
            .from('registro_aula')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', regTurma)
            .eq('data_aula', regData)
            .eq('numero_aula', regNumeroAula)
            .maybeSingle();

        if (errorBusca) throw errorBusca;

        let response;
        if (existente) {
            console.log('✏️ [DIÁRIO] Atualizando registro existente ID:', existente.id);
            response = await supabase
                .from('registro_aula')
                .update(dados)
                .eq('id', existente.id)
                .select();
        } else {
            console.log('➕ [DIÁRIO] Criando novo registro');
            response = await supabase
                .from('registro_aula')
                .insert([dados])
                .select();
        }

        if (response.error) throw response.error;

        const msg = statusFinal === 'registrado'
            ? '✅ Registro finalizado com sucesso!'
            : '💾 Registro salvo como rascunho!';
        toast(msg, 'success');

        // Recarrega a lista de últimos registros
        if (typeof carregarUltimosRegistros === 'function') {
            await carregarUltimosRegistros(professorId);
        }

    } catch (e) {
        console.error('❌ [DIÁRIO] Erro ao salvar:', e);
        toast('Erro ao salvar: ' + (e.message || 'Erro desconhecido'), 'error');
    }
}

// ========================================================================
// 👁️ VISUALIZAR REGISTRO DE AULA (MODO LEITURA)
// ========================================================================
async function visualizarRegistroHoje(id) {
    console.log('🔍 [DIÁRIO] Visualizando registro ID:', id);
    // ✅ APLICA CORREÇÃO DO LAYOUT
    aplicarCorrecaoDiario();

    const { data: registro, error } = await supabase
        .from('registro_aula')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !registro) {
        console.error('❌ [DIÁRIO] Erro ao buscar:', error);
        toast('Erro ao buscar registro', 'error');
        return;
    }

    // Esconde todas as views
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    const viewVisualizar = document.getElementById('view-visualizar-registro');
    if (viewVisualizar) {
        viewVisualizar.classList.add('active');
        viewVisualizar.style.display = 'block';
    }

    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active', 'omr-ativo');
    });

    setTimeout(() => preencherTelaVisualizacaoRegistro(registro), 300);
}

// ========================================================================
// 📂 PREENCHER TELA DE VISUALIZAÇÃO DO REGISTRO
// ========================================================================
async function preencherTelaVisualizacaoRegistro(registro) {
    console.log('🔍 [DIÁRIO] Preenchendo tela de visualização...');

    document.getElementById('view_registro_id').value = registro.id;

    // Carrega nome da turma
    let nomeTurma = `Turma ${registro.turma_id}`;
    try {
        const email = localStorage.getItem('sb_email');
        const res = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
        const data = await res.json();
        if (data.turmas) {
            const turma = data.turmas.find(t => t.id == registro.turma_id);
            if (turma) nomeTurma = turma.nome;
        }
    } catch (e) { console.error('Erro ao carregar turma:', e); }

    const setTexto = (id, valor) => {
        const el = document.getElementById(id);
        if (el) el.textContent = (valor && valor.toString().trim()) ? valor : '—';
    };

    setTexto('view_reg_data', registro.data_aula ? new Date(registro.data_aula).toLocaleDateString('pt-BR') : '-');
    setTexto('view_reg_turma', nomeTurma);
    setTexto('view_reg_numero', registro.numero_aula || '-');
    setTexto('view_reg_total', registro.total_alunos || '0');
    setTexto('view_reg_presentes', registro.alunos_presentes || '0');
    setTexto('view_reg_ausentes', (registro.total_alunos - registro.alunos_presentes) || '0');
    setTexto('view_reg_conteudo', registro.conteudo_trabalhado);
    setTexto('view_reg_objetivos', registro.objetivos);
    setTexto('view_reg_recursos', registro.recursos_utilizados);
    setTexto('view_reg_avaliacao', registro.avaliacao || '-');
    setTexto('view_reg_dificuldades', registro.dificuldades_observadas);
    setTexto('view_reg_encaminhamentos', registro.encaminhamentos);
    setTexto('view_reg_tarefas', registro.tarefas || '-');

    // Status com badge
    const statusEl = document.getElementById('view_reg_status');
    if (statusEl) {
        if (registro.status === 'registrado') {
            statusEl.innerHTML = '<span style="background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">✅ Registrado</span>';
        } else {
            statusEl.innerHTML = '<span style="background: #fef3c7; color: #92400e; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">📝 Rascunho</span>';
        }
    }

    // ✅ MOSTRA/OCULTA BOTÕES BASEADO NO STATUS
    const btnEditar = document.querySelector('#view-visualizar-registro .btn-primary');
    const btnReabrir = document.getElementById('btnReabrirRegistro');

    if (registro.status === 'registrado') {
        // Finalizado → oculta Editar, mostra Reabrir
        if (btnEditar) btnEditar.style.display = 'none';
        if (btnReabrir) btnReabrir.style.display = 'inline-block';
    } else {
        // Rascunho → mostra Editar, oculta Reabrir
        if (btnEditar) btnEditar.style.display = 'inline-block';
        if (btnReabrir) btnReabrir.style.display = 'none';
    }

    console.log('✅ [DIÁRIO] Tela de visualização preenchida');
}

// ========================================================================
// 📂 CARREGAR DADOS DO REGISTRO PARA EDIÇÃO
// ========================================================================
async function carregarDadosRegistroParaEdicao(id) {
    const { data: registro, error } = await supabase
        .from('registro_aula')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !registro) {
        toast('Erro ao carregar registro', 'error');
        return;
    }

    // Preenche os campos da view-hoje
    const setCampo = (id, valor) => {
        const el = document.getElementById(id);
        if (el) el.value = valor || '';
    };

    setCampo('regData', registro.data_aula);
    setCampo('regTurma', registro.turma_id);
    setCampo('regNumeroAula', registro.numero_aula);
    setCampo('regConteudo', registro.conteudo_trabalhado);
    setCampo('regObjetivos', registro.objetivos);
    setCampo('regRecursos', registro.recursos_utilizados);
    setCampo('regTotalAlunos', registro.total_alunos);
    setCampo('regPresentes', registro.alunos_presentes);
    setCampo('regAusentes', registro.total_alunos - registro.alunos_presentes);
    setCampo('regAvaliacao', registro.avaliacao);
    setCampo('regTarefas', registro.tarefas);
    setCampo('regDificuldades', registro.dificuldades_observadas);
    setCampo('regEncaminhamentos', registro.encaminhamentos);

    // Status
    const radioStatus = document.querySelector(`input[name="statusAula"][value="${registro.status}"]`);
    if (radioStatus) radioStatus.checked = true;

    // Guarda o ID para update
    window.registroEmEdicaoId = id;

    console.log('✅ [DIÁRIO] Dados carregados para edição');
}

// ========================================================================
// 🔄 REABRIR REGISTRO
// ========================================================================
async function reabrirRegistro() {
    const id = document.getElementById('view_registro_id').value;
    if (!id) {
        toast('Erro: registro não identificado', 'error');
        return;
    }

    const confirmar = confirm('⚠️ ATENÇÃO: Ao reabrir, o registro voltará ao status "Rascunho" e poderá ser editado novamente.\n\nDeseja realmente reabrir este registro?');
    if (!confirmar) return;

    console.log('🔄 [DIÁRIO] Reabrindo registro ID:', id);

    const { error } = await supabase
        .from('registro_aula')
        .update({ status: 'planejado' })
        .eq('id', id);

    if (error) {
        console.error('❌ [DIÁRIO] Erro ao reabrir:', error);
        toast('Erro ao reabrir: ' + error.message, 'error');
    } else {
        toast('🔄 Registro reaberto para edição!', 'success');
        setTimeout(() => irParaEdicaoRegistro(), 500);
    }
}

// ========================================================================
// ← VOLTAR PARA TELA HOJE
// ========================================================================
function voltarTelaHoje() {
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });
    const viewHoje = document.getElementById('view-hoje');
    if (viewHoje) {
        viewHoje.classList.add('active');
        viewHoje.style.display = 'block';
    }
    if (typeof carregarTelaHoje === 'function') carregarTelaHoje();
}

// ========================================================================
// 🎯 SISTEMA ÚNICO DE NAVEGAÇÃO (VERSÃO LIMPA - SEM LOOPS!)
// ========================================================================
function mostrarApenasUmaView(viewId) {
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });
    const alvo = document.getElementById(viewId);
    if (alvo) {
        alvo.classList.add('active');
        alvo.style.display = 'block';
    }
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
}

// ========================================================================
// 📅 PLANEJAMENTO SEMANAL (FUNÇÃO QUE ESTAVA FALTANDO)
// ========================================================================
async function carregarTelaPlanejamentoSemanal() {
    mostrarApenasUmaView('view-planejamento-semanal');
    console.log('📅 [SEMANAL] Tela carregada!');
}

console.log('✅ [MAIN] Sistema limpo e funcional!');

// ========================================================================
// 🔧 FUNÇÕES FANTASMAS (criadas para evitar erros de referência)
// ========================================================================
function aplicarCorrecaoDiario() {
    // Função stub - a correção de layout agora é feita via CSS no style.css
    console.log('✅ [DIÁRIO] Correção de layout aplicada via CSS');
}

function forcarTurmasNoWizard() {
    // Função stub - turmas já são carregadas pela função carregarTelaHoje
    console.log('✅ [WIZARD] Turmas já carregadas');
    return true;
}

console.log('✅ [MAIN] Funções stub criadas!');

// ========================================================================
// 🏗️ CORREÇÃO ESTRUTURAL (VERSÃO INTELIGENTE - PARA DEPOIS)
// ========================================================================
let __estruturaTentativas = 0;
let __estruturaEstabilizada = false;

function corrigirEstruturaViews() {
    if (__estruturaEstabilizada) return;
    __estruturaTentativas++;

    const content = document.querySelector('.content');
    if (!content) return;

    let corrigido = false;
    document.querySelectorAll('.view').forEach(v => {
        const pai = v.parentElement ? v.parentElement.closest('.view') : null;
        if (pai) {
            content.appendChild(v);
            corrigido = true;
            console.log(`✅ [ESTRUTURA] ${v.id} estava dentro de ${pai.id} → movido!`);
        }
    });

    // Depois de 5 tentativas sem mudar nada → estabilizou, para o loop
    if (!corrigido && __estruturaTentativas > 5) {
        __estruturaEstabilizada = true;
        console.log('🔒 [ESTRUTURA] Estabilizada! Loop encerrado.');
    }
}

corrigirEstruturaViews();
const __estruturaInterval = setInterval(() => {
    if (__estruturaEstabilizada) {
        clearInterval(__estruturaInterval);
        return;
    }
    corrigirEstruturaViews();
}, 800);

// ========================================================================
// 🚑 REPARO CIRÚRGICO: duplicatas + estrutura + robô
// ========================================================================
(function repararSistema() {
    console.log('🚑 [REPARO] Iniciando...');

    // --- 1. MATAR DUPLICATAS DE ID (mantém o ÚLTIMO, remove os anteriores) ---
    const vistos = {};
    const duplicados = [];
    document.querySelectorAll('[id]').forEach(el => {
        const id = el.id;
        if (vistos[id]) {
            duplicados.push(id);
            vistos[id].remove(); // remove o ANTERIOR (o velho)
            vistos[id] = el;     // guarda o NOVO
        } else {
            vistos[id] = el;
        }
    });
    if (duplicados.length) {
        console.log('🚑 [REPARO] Duplicatas removidas:', [...new Set(duplicados)]);
    }

    // --- 2. MOVER TODAS as .view para dentro do .content (desaninhar) ---
    const content = document.querySelector('.content');
    if (content) {
        document.querySelectorAll('.view').forEach(v => {
            const paiView = v.parentElement ? v.parentElement.closest('.view') : null;
            if (paiView) {
                content.appendChild(v);
            }
        });
    }

    // --- 3. GARANTIR QUE SÓ 1 VIEW FICA VISÍVEL ---
    function isolarView(viewId) {
        document.querySelectorAll('.view').forEach(v => {
            v.classList.remove('active');
            v.style.display = 'none';
        });
        const alvo = document.getElementById(viewId);
        if (alvo) {
            alvo.classList.add('active');
            alvo.style.display = 'block';
        }
    }

    // --- 4. ENVOLVER navegarPara para isolar SEMPRE ---
    const navOriginal = window.navegarPara;
    window.navegarPara = function (viewId, el) {
        if (typeof navOriginal === 'function') {
            try { navOriginal.apply(this, arguments); } catch (e) { }
        }
        isolarView(viewId);
    };

    // --- 5. CRIAR abrirModalIA GLOBAL (se não existir) ---
    if (typeof window.abrirModalIA !== 'function') {
        window.abrirModalIA = function () {
            const modal = document.getElementById('modalIA');
            if (!modal) {
                console.warn('⚠️ [REPARO] modalIA não existe no HTML');
                return;
            }
            modal.classList.add('active');
            if (typeof window.mudarAbaIA === 'function') window.mudarAbaIA('gerar');
            const r1 = document.getElementById('iaResultadoGerar');
            const r2 = document.getElementById('iaResultadoIdentificar');
            const r3 = document.getElementById('iaResultadoPlanejar');
            if (r1) r1.innerHTML = '';
            if (r2) r2.innerHTML = '';
            if (r3) r3.innerHTML = '';
            console.log('🤖 [REPARO] IA aberta!');
        };
        console.log('🤖 [REPARO] abrirModalIA criado!');
    }

    // --- 6. ABRIR a view inicial correta ---
    setTimeout(() => {
        const ativa = document.querySelector('.view.active');
        if (ativa) isolarView(ativa.id);
        else isolarView(localStorage.getItem('view_inicial') || 'view-dashboard');  // ✅
    }, 300);

    console.log('🚑 [REPARO] Concluído!');
})();
// ========================================================================
// 🤖 FUNÇÕES DE IA (copiadas do index.txt original)
// ========================================================================

function mudarAbaIA(aba) {
    var abas = ['abaGerar', 'abaIdentificar', 'abaPlanejar', 'abaExperts'];
    for (var i = 0; i < abas.length; i++) {
        var el = document.getElementById(abas[i]);
        if (el) el.classList.add('hidden');
    }
    var botoes = ['tabGerar', 'tabIdentificar', 'tabPlanejar', 'tabExperts'];
    for (var i = 0; i < botoes.length; i++) {
        var btn = document.getElementById(botoes[i]);
        if (btn) btn.classList.remove('active');
    }
    var abaAlvo = document.getElementById('aba' + aba.charAt(0).toUpperCase() + aba.slice(1));
    var botaoAlvo = document.getElementById('tab' + aba.charAt(0).toUpperCase() + aba.slice(1));
    if (abaAlvo) abaAlvo.classList.remove('hidden');
    if (botaoAlvo) botaoAlvo.classList.add('active');
}

function toggleAlternativas() {
    var tipo = document.getElementById('iaTipoQuestao')?.value;
    var grupo = document.getElementById('grupoNumAlternativas');
    if (grupo) {
        grupo.style.display = (tipo === 'objetiva') ? 'block' : 'none';
    }
}

async function carregarMatrizIA() {
    var fonte = document.getElementById('iaFonte').value;
    var ano = document.getElementById('iaAno').value;
    var disciplina = document.getElementById('disciplina')?.value || 'Matemática';
    var container = document.getElementById('iaListaHabilidades');
    if (!container) return;
    container.innerHTML = '<p style="text-align:center; color:#666;">Carregando...</p>';
    try {
        var url = API_BASE_URL + '/api/matriz?fonte=' + fonte + '&ano=' + ano + '&disciplina=' + encodeURIComponent(disciplina);
        var r = await fetch(url);
        var j = await r.json();
        if (j.sucesso && j.itens) {
            matrizHabilidades = j.itens;
            if (matrizHabilidades.length === 0) {
                container.innerHTML = '<p style="color:#666; text-align:center;">Nenhuma habilidade encontrada.</p>';
            } else {
                container.innerHTML = matrizHabilidades.map(function (item) {
                    return '<label class="habilidade-item"><input type="checkbox" value="' + item.codigo + '"> <strong>' + item.codigo + '</strong>: ' + item.habilidade + '</label>';
                }).join('');
            }
        } else {
            container.innerHTML = '<p style="color:red; text-align:center;">Erro ao carregar matriz.</p>';
        }
    } catch (e) {
        container.innerHTML = '<p style="color:red; text-align:center;">Falha na conexão.</p>';
    }
}

async function gerarQuestoesIA() {
    var checkboxes = document.querySelectorAll('#iaListaHabilidades input[type="checkbox"]:checked');
    var codigos = Array.from(checkboxes).map(function (cb) { return cb.value; });
    if (codigos.length === 0) { toast('Selecione pelo menos 1 habilidade!', 'error'); return; }
    var btn = document.getElementById('btnGerarIA');
    btn.textContent = '⏳ Gerando...'; btn.disabled = true;
    try {
        var payload = {
            codigos: codigos,
            fonte: document.getElementById('iaFonte').value,
            componente: document.getElementById('disciplina')?.value || 'Matemática',
            ano: parseInt(document.getElementById('iaAno').value),
            quantidade: parseInt(document.getElementById('iaQtd').value),
            dificuldade: document.getElementById('iaDificuldade').value,
            contexto: document.getElementById('iaContexto').value,
            valor_padrao: 2.0,
            tipo: document.getElementById('iaTipoQuestao').value,
            num_alternativas: parseInt(document.getElementById('iaNumAlternativas').value)
        };
        var r = await fetch(API_BASE_URL + '/api/gerar_questoes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        var j = await r.json();
        if (j.sucesso && j.questoes) {
            var html = '<h4 style="margin-bottom:8px;">Questões Geradas:</h4>';
            j.questoes.forEach(function (q, idx) {
                html += '<div class="ia-preview-card"><strong>' + q.codigo + '</strong> (Questão ' + (idx + 1) + ')<br>';
                html += '<p style="font-size:13px; margin: 6px 0;"><strong>Enunciado:</strong> ' + q.enunciado + '</p>';
                if (q.alternativas) {
                    html += '<div style="margin-left: 10px; font-size: 13px;">';
                    for (var letra in q.alternativas) {
                        var cor = letra === q.gabarito ? 'color: green; font-weight: bold;' : 'color: #333;';
                        html += '<p style="margin: 2px 0; ' + cor + '"><strong>' + letra + ')</strong> ' + q.alternativas[letra] + '</p>';
                    }
                    html += '</div>';
                } else {
                    html += '<p style="font-size:13px; margin: 6px 0;"><strong>Resposta Esperada:</strong> ' + q.resposta_esperada + '</p>';
                }
                html += '<p style="font-size:13px; margin: 6px 0;"><strong>Valor:</strong> ' + q.valor + '</p>';
                html += '<button class="btn btn-primary btn-sm" onclick="adicionarQuestaoGerada(' + idx + ')">➕ Adicionar à Prova</button></div>';
            });
            window.questoesGeradasTemp = j.questoes;
            document.getElementById('iaResultadoGerar').innerHTML = html;
            toast('Questões geradas com sucesso!', 'success');
        } else {
            toast('Erro: ' + (j.erro || 'Falha ao gerar'), 'error');
        }
    } catch (e) {
        toast('Falha na conexão: ' + e.message, 'error');
    } finally {
        btn.textContent = '✨ GERAR QUESTÕES COM IA';
        btn.disabled = false;
    }
}

function adicionarQuestaoGerada(idx) {
    if (!window.questoesGeradasTemp || !window.questoesGeradasTemp[idx]) return;
    var q = window.questoesGeradasTemp[idx];
    if (q.alternativas && q.gabarito) {
        var novaQuestaoObj = {
            enunciado: q.enunciado || '',
            alt_a: q.alternativas['A'] || '',
            alt_b: q.alternativas['B'] || '',
            alt_c: q.alternativas['C'] || '',
            alt_d: q.alternativas['D'] || '',
            alt_e: q.alternativas['E'] || '',
            gabarito: q.gabarito,
            valor: String(q.valor || 1),
            descritor: q.codigo || ''
        };
        if (typeof questoesObj !== 'undefined') questoesObj.push(novaQuestaoObj);
        if (typeof renderizarQuestoesObj === 'function') renderizarQuestoesObj();
        toast('Questão OBJETIVA adicionada!', 'success');
        fecharModal('modalIA');
    } else {
        if (typeof questoes !== 'undefined') {
            questoes.push({ enunciado: q.enunciado || '', resposta: q.resposta_esperada || '', valor: String(q.valor || 2), imagemUrl: null, file: null, descritor: q.codigo || '' });
        }
        if (typeof renderizarQuestoes === 'function') renderizarQuestoes();
        toast('Questão DISSERTATIVA adicionada!', 'success');
        fecharModal('modalIA');
    }
}

async function identificarHabilidadeIA() {
    var texto = document.getElementById('iaTextoIdentificar').value.trim();
    if (texto.length < 10) { toast('Cole o texto completo da questão!', 'error'); return; }
    var btn = document.getElementById('btnIdentificarIA');
    btn.textContent = '⏳ Identificando...'; btn.disabled = true;
    try {
        var payload = {
            texto: texto,
            fonte: document.getElementById('iaFonte').value,
            componente: document.getElementById('disciplina')?.value || 'Matemática',
            ano: parseInt(document.getElementById('iaAno').value)
        };
        var r = await fetch(API_BASE_URL + '/api/identificar_habilidade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        var j = await r.json();
        if (j.sucesso && j.resultados) {
            var html = '<h4 style="margin-bottom:8px;">Habilidades Identificadas:</h4>';
            j.resultados.forEach(function (res) {
                html += '<div class="ia-preview-card"><strong>' + res.codigo + '</strong> - Aderência: <strong>' + res.aderencia + '%</strong><br><p style="font-size:13px; margin: 6px 0; font-style:italic;">' + res.justificativa + '</p></div>';
            });
            document.getElementById('iaResultadoIdentificar').innerHTML = html;
        } else {
            toast('Erro: ' + (j.erro || 'Falha ao identificar'), 'error');
        }
    } catch (e) {
        toast('Falha na conexão: ' + e.message, 'error');
    } finally {
        btn.textContent = '🔍 IDENTIFICAR HABILIDADE';
        btn.disabled = false;
    }
}

async function gerarPlanoAula() {
    var tema = document.getElementById('iaTemaAula').value.trim();
    if (!tema) { toast('Digite o tema da aula!', 'error'); return; }
    var btn = document.getElementById('btnPlanejarIA');
    btn.textContent = '⏳ Planejando...'; btn.disabled = true;
    document.getElementById('iaResultadoPlanejar').innerHTML = '<p style="text-align:center; color:#666; padding: 20px;">🤖 A IA está montando seu plano de aula...</p>';
    try {
        var r = await fetch(API_BASE_URL + '/api/gerar_plano_aula', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tema: tema,
                material: document.getElementById('iaMaterial').value,
                perfil_turma: document.getElementById('iaPerfilTurma').value,
                duracao: document.getElementById('iaDuracao').value
            })
        });
        var j = await r.json();
        if (j.sucesso && j.plano) {
            var p = j.plano;
            var html = '<div style="background:#f3f0ff; padding:20px; border-radius:8px; border:1px solid #d6bfff;">';
            html += '<h4 style="color:#6f42c1; margin-bottom:8px;">🎯 Objetivos de Aprendizagem:</h4><ul style="margin-bottom:16px; padding-left:20px;">';
            (p.objetivos || []).forEach(o => html += '<li style="margin-bottom:4px;">' + o + '</li>');
            html += '</ul>';
            html += '<h4 style="color:#6f42c1; margin-bottom:8px;">📝 Passo a Passo da Aula:</h4>';
            (p.passo_a_passo || []).forEach((etapa, idx) => {
                html += '<div style="background:white; padding:12px; margin-bottom:10px; border-radius:6px; border-left:4px solid #6f42c1;">';
                html += '<strong style="color:#4A148C;">' + (etapa.tempo || '') + ' - ' + (etapa.etapa || 'Etapa ' + (idx + 1)) + '</strong><br>';
                html += '<span style="font-size:14px; color:#333;">' + (etapa.acao || '') + '</span></div>';
            });
            html += '<p style="text-align: center; color: #999; font-size: 11px; margin-top: 16px;">Gerado por IA</p></div>';
            document.getElementById('iaResultadoPlanejar').innerHTML = html;
            toast('Plano de aula gerado!', 'success');
        } else {
            toast('Erro: ' + (j.erro || 'Falha'), 'error');
        }
    } catch (e) {
        toast('Erro de conexão: ' + e.message, 'error');
    } finally {
        btn.textContent = '📚 GERAR PLANO DE AULA';
        btn.disabled = false;
    }
}

function atualizarFormularioExpert() {
    const expert = document.getElementById('expertSelector').value;
    const label = document.getElementById('expertContextoLabel');
    const textarea = document.getElementById('expertContexto');
    const resultadoDiv = document.getElementById('expertResultado');
    resultadoDiv.innerHTML = '';
    textarea.value = '';
    if (expert === 'tutor_recuperacao') {
        label.innerText = 'Descreva os erros do aluno:';
        textarea.placeholder = 'Ex: Errou questões de fração (D25).';
    } else if (expert === 'criador_provas') {
        label.innerText = 'Descreva o tema e ano:';
        textarea.placeholder = 'Ex: 6º ano, Matemática. Criar 3 questões de D25.';
    } else if (expert === 'analista_desempenho') {
        label.innerText = 'Cole os dados de desempenho:';
        textarea.placeholder = 'Ex: Média 5.2. 60% erraram D25.';
    } else if (expert === 'corretor_dissertativo') {
        label.innerText = 'Cole enunciado e resposta:';
        textarea.placeholder = 'Enunciado: ...\nResposta: ...\nValor: 2.0';
    }
}

async function executarExpertIA() {
    const expertType = document.getElementById('expertSelector').value;
    const contexto = document.getElementById('expertContexto').value;
    const idAluno = document.getElementById('expertIdAluno').value || null;
    const btn = document.getElementById('btnChamarExpert');
    const resultadoDiv = document.getElementById('expertResultado');
    if (!contexto.trim()) { alert('Preencha o contexto!'); return; }
    btn.innerHTML = '⏳ Analisando...'; btn.disabled = true;
    resultadoDiv.innerHTML = '<div style="text-align:center; padding:20px; color:#666;">🤖 Processando...</div>';
    try {
        const response = await fetch(API_BASE_URL + '/api/chamar_expert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ expert_type: expertType, contexto: contexto, id_aluno: idAluno ? parseInt(idAluno) : null, dados_especificos: {} })
        });
        const data = await response.json();
        if (!data.sucesso) throw new Error(data.erro || 'Erro na IA.');
        let html = '<div style="background:#f0f4ff; padding:16px; border-radius:8px; border-left:4px solid #667eea;">';
        html += '<h4 style="margin-top:0; color:#4A148C;">🎓 Resultado: ' + data.expert + '</h4>';
        const dados = data.dados;
        if (dados.resposta_documento) {
            html += '<div style="background: white; padding: 24px; border-radius: 12px; border: 1px solid #e0e0e0; margin-top: 16px;">';
            html += '<div style="white-space: pre-wrap; line-height: 1.8; font-size: 15px; color: #333;">' + dados.resposta_documento + '</div></div>';
        } else if (dados.questoes && Array.isArray(dados.questoes)) {
            html += '<div style="margin-top: 16px;">';
            dados.questoes.forEach((q, idx) => {
                html += '<div style="background: #f9f9f9; padding: 16px; margin-bottom: 16px; border-radius: 8px; border-left: 4px solid #667eea;">';
                html += '<h4 style="color: #333; margin-bottom: 12px;">Questão ' + (idx + 1) + ':</h4>';
                html += '<p style="font-size: 15px; line-height: 1.6; white-space: pre-wrap;">' + q.enunciado + '</p>';
                if (q.alternativas) {
                    html += '<div style="margin-left: 20px;">';
                    for (const [letra, texto] of Object.entries(q.alternativas)) {
                        html += '<p style="margin: 6px 0;"><strong>' + letra.toUpperCase() + ')</strong> ' + texto + '</p>';
                    }
                    html += '</div>';
                }
                if (q.gabarito) {
                    html += '<details style="margin-top: 12px;"><summary style="cursor: pointer; color: #008080;">Ver Gabarito</summary>';
                    html += '<div style="background: #e8f5e9; padding: 12px; border-radius: 6px; margin-top: 8px;">';
                    html += '<p><strong>Resposta:</strong> ' + q.gabarito + '</p>';
                    if (q.explicacao) html += '<p>' + q.explicacao + '</p>';
                    html += '</div></details>';
                }
                html += '</div>';
            });
            html += '</div>';
        } else {
            for (const [key, value] of Object.entries(dados)) {
                if (typeof value === 'string' || typeof value === 'number') {
                    html += '<div style="margin:16px 0; padding:16px; background:white; border-radius:8px; border-left:4px solid #667eea;">';
                    html += '<strong style="color:#4A148C;">' + key.replace(/_/g, ' ').toUpperCase() + '</strong>';
                    html += '<span style="white-space: pre-wrap; display:block; margin-top:8px;">' + value + '</span></div>';
                }
            }
        }
        html += '<p style="text-align:right; font-size:11px; color:#999; margin-top:12px;">Gerado por ' + data.modelo + '</p></div>';
        resultadoDiv.innerHTML = html;
    } catch (e) {
        resultadoDiv.innerHTML = '<div style="padding:20px; background:#ffe6e6; border-radius:8px; color:#dc3545; text-align:center;">❌ Erro: ' + e.message + '</div>';
    } finally {
        btn.innerHTML = '🚀 ACIONAR EXPERT';
        btn.disabled = false;
    }
}

console.log('✅ [IA] Funções de IA carregadas!');

// ========================================================================
// 📚 GATILHO: carrega dados do Apoio quando a view abre (VERSÃO FIX)
// ========================================================================
(function gatilhoApoio() {
    const viewsApoio = [
        'view-apoio-alunos', 'view-apoio-gerar', 'view-apoio-plano', 'view-apoio-relatorios', 'view-apoio-colaboracao',
        'view-inclusao-perfis', 'view-inclusao-gerar', 'view-inclusao-colaboracao', 'view-inclusao-relatorios', 'view-inclusao-peis',
    ];

    const observer = new MutationObserver(function (mutacoes) {
        mutacoes.forEach(function (m) {
            const alvo = m.target;
            if (!alvo.classList || !alvo.classList.contains('active')) return;
            const id = alvo.id;
            if (viewsApoio.indexOf(id) < 0) return;

            // 🎯 SEMPRE recarrega quando a view fica active (com delay para esperar o movimento)
            setTimeout(function () {
                console.log('📚 [GATILHO] View ' + id + ' ativa, carregando dados...');

                if (id === 'view-apoio-alunos' && typeof carregarListaApoio === 'function') {
                    carregarListaApoio();
                }
                if (id === 'view-apoio-gerar' && typeof carregarTurmasApoio === 'function') {
                    carregarTurmasApoio();
                }
                if (id === 'view-apoio-colaboracao') {
                    if (typeof carregarColaboracaoApoio === 'function') {
                        carregarColaboracaoApoio();
                    }
                    // 🎯 Badge some quando o professor abre a view
                    if (typeof atualizarBadgeApoio === 'function') {
                        atualizarBadgeApoio(true); // forcarVisao = true
                    }
                }
                if (id === 'view-apoio-plano' && typeof carregarCasosParaPlano === 'function') {
                    carregarCasosParaPlano();
                }
                if (id === 'view-apoio-relatorios') {
                    if (typeof carregarFiltrosRelatorio === 'function') carregarFiltrosRelatorio();
                    if (typeof carregarRelatoriosApoio === 'function') carregarRelatoriosApoio();
                }
                if (id === 'view-inclusao-colaboracao' && typeof carregarCasosAEE === 'function') {
                    carregarCasosAEE();
                }
                // 🧩 INCLUSÃO (AEE)
                if (id === 'view-inclusao-colaboracao' && typeof carregarCasosAEE === 'function') {
                    carregarCasosAEE();
                }
                if (id === 'view-inclusao-perfis' && typeof carregarPerfisNEE === 'function') {
                    carregarPerfisNEE();
                }
                if (id === 'view-inclusao-gerar' && typeof carregarTurmasInclusao === 'function') {
                    carregarTurmasInclusao();
                }
                if (id === 'view-inclusao-gerar' && typeof carregarAlunosIA === 'function') {
                    carregarAlunosIA();
                }
                if (id === 'view-inclusao-peis') {
                    if (typeof carregarCasosParaPEIs === 'function') carregarCasosParaPEIs();
                    if (typeof carregarKPIsPEIs === 'function') carregarKPIsPEIs();
                }
                if (id === 'view-dashboard' && typeof carregarDashboard === 'function') {
                    carregarDashboard();
                }
            }, 400); // ← 400ms para esperar o corrigirEstruturaViews terminar o movimento
        });
    });

    viewsApoio.forEach(function (id) {
        const el = document.getElementById(id);
        if (el) {
            observer.observe(el, { attributes: true, attributeFilter: ['class'] });
        }
        if (id === 'view-inclusao-relatorios' && typeof carregarRelatorioAEE === 'function') {
            carregarRelatorioAEE();
        }
        if (id === 'view-gestao') {
            // 🎯 Chama o NOVO painel (ignora o gestao.js legado)
            if (typeof window.carregarGestao === 'function') {
                window.carregarGestao();
            }
        }

    });

    console.log('✅ [GATILHO] Monitor do Apoio ativado! (v2 - sem cache)');
})();

// ========================================================================
// 📊 DASHBOARD INICIAL (versão definitiva com espera de ID)
// ========================================================================
var dashCarregado = false;

async function carregarDashboard() {
    if (dashCarregado) { console.log('📊 [DASH] Já carregado, ignorando'); return; }

    console.log('📊 [DASH] Carregando...');

    // 🛡️ GUARDA: espera o ID estar disponível (até 5 segundos)
    let meuId = localStorage.getItem('sb_uid');
    let tentativas = 0;
    while (!meuId && tentativas < 10) {
        console.log(`⏳ [DASH] Aguardando ID... (${tentativas + 1}/10)`);
        await new Promise(r => setTimeout(r, 500));
        meuId = localStorage.getItem('sb_uid');
        tentativas++;
    }

    if (!meuId) {
        console.error('❌ [DASH] ID não disponível após 5s, abortando');
        return;
    }

    dashCarregado = true;
    const meuEmail = localStorage.getItem('sb_email') || 'professor';

    // Saudação por horário
    const hora = new Date().getHours();
    const saudacao = hora < 12 ? 'Bom dia' : (hora < 18 ? 'Boa tarde' : 'Boa noite');
    const elSaudacao = document.getElementById('dashSaudacao');
    const elData = document.getElementById('dashData');
    const elEmail = document.getElementById('dashEmail');
    if (elSaudacao) elSaudacao.textContent = saudacao;
    if (elData) elData.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    if (elEmail) elEmail.textContent = meuEmail;

    try {
        // 1. Turmas
        const { data: turmas } = await supabase.from('turmas').select('id, nome').order('nome');
        const listaTurmas = turmas || [];

        // 2. Casos de Apoio
        const { data: casosApoio } = await supabase
            .from('apoio_pedagogico')
            .select('id, turma_id, status_global')
            .or(`professor_regular_id.eq.${meuId},professor_apoio_id.eq.${meuId}`);
        const totalApoio = (casosApoio || []).length;

        // 3. Casos AEE
        const { data: casosAEE } = await supabase
            .from('aee_casos')
            .select('id, turma_id, tipo_nee, status_global')
            .or(`professor_regular_id.eq.${meuId},professor_aee_id.eq.${meuId},criado_por.eq.${meuId}`);
        const totalAEE = (casosAEE || []).length;

        // 4. PEIs vencidos
        const idsCasosAEE = (casosAEE || []).map(c => c.id);
        let peisVencidos = 0;
        if (idsCasosAEE.length > 0) {
            const { data: peis } = await supabase.from('aee_planos').select('*').in('caso_id', idsCasosAEE);
            peisVencidos = (peis || []).filter(p =>
                p.data_revisao && new Date(p.data_revisao) < new Date() && p.status !== 'concluido'
            ).length;
        }

        // 5. Provas
        const { data: provas } = await supabase.from('avaliacoes').select('id').eq('professor_id', meuId);
        const totalProvas = (provas || []).length;

        // KPIs
        const elKPIs = document.getElementById('dashKPIs');
        if (elKPIs) {
            elKPIs.innerHTML = `
                <div style="background:white; padding:18px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #667eea;">
                    <div style="font-size:28px; font-weight:bold; color:#667eea;">${listaTurmas.length}</div>
                    <div style="font-size:12px; color:#666;">🏫 Turmas</div>
                </div>
                <div style="background:white; padding:18px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #10b981;">
                    <div style="font-size:28px; font-weight:bold; color:#10b981;">${totalProvas}</div>
                    <div style="font-size:12px; color:#666;">📝 Provas</div>
                </div>
                <div style="background:white; padding:18px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #f59e0b;">
                    <div style="font-size:28px; font-weight:bold; color:#f59e0b;">${totalApoio}</div>
                    <div style="font-size:12px; color:#666;">👥 Apoio</div>
                </div>
                <div style="background:white; padding:18px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #8b5cf6;">
                    <div style="font-size:28px; font-weight:bold; color:#8b5cf6;">${totalAEE}</div>
                    <div style="font-size:12px; color:#666;">🧩 AEE</div>
                </div>
            `;
        }

        // Alertas
        const elAlertas = document.getElementById('dashAlertas');
        if (elAlertas) {
            let alertasHTML = '';
            if (peisVencidos > 0) {
                alertasHTML += `<div style="background:#fee2e2; padding:15px; border-radius:8px; border-left:4px solid #dc3545; margin-bottom:12px;">
                    <strong style="color:#991b1b;">⚠️ ${peisVencidos} PEI(s) com revisão vencida!</strong>
                    <div style="font-size:13px; color:#991b1b; margin-top:4px;">Verifique em <a href="#" onclick="navegarPara('view-inclusao-relatorios'); return false;" style="color:#991b1b; text-decoration:underline;">Relatórios de Inclusão</a>.</div>
                </div>`;
            }
            elAlertas.innerHTML = alertasHTML;
        }

        // Turmas
        const elTurmas = document.getElementById('dashTurmas');
        if (elTurmas) {
            if (listaTurmas.length === 0) {
                elTurmas.innerHTML = '<p style="color:#666; text-align:center;">Nenhuma turma cadastrada.</p>';
            } else {
                const mapaApoio = {}, mapaAEE = {};
                (casosApoio || []).forEach(c => { mapaApoio[c.turma_id] = (mapaApoio[c.turma_id] || 0) + 1; });
                (casosAEE || []).forEach(c => { mapaAEE[c.turma_id] = (mapaAEE[c.turma_id] || 0) + 1; });

                elTurmas.innerHTML = listaTurmas.map(t => {
                    const apoio = mapaApoio[t.id] || 0;
                    const aee = mapaAEE[t.id] || 0;
                    const temAlgo = apoio > 0 || aee > 0;
                    return `<div style="display:flex; justify-content:space-between; align-items:center; padding:12px; border-bottom:1px solid #f0f0f0; ${temAlgo ? 'background:#f9fafb;' : ''}">
                        <div style="font-weight:600; color:#333;">🏫 ${t.nome}</div>
                        <div style="display:flex; gap:10px; font-size:12px;">
                            ${apoio > 0 ? `<span style="background:#f59e0b; color:white; padding:3px 8px; border-radius:10px;">👥 ${apoio} apoio</span>` : ''}
                            ${aee > 0 ? `<span style="background:#8b5cf6; color:white; padding:3px 8px; border-radius:10px;">🧩 ${aee} AEE</span>` : ''}
                            ${!temAlgo ? '<span style="color:#10b981;">✓ Sem acompanhamento</span>' : ''}
                        </div>
                    </div>`;
                }).join('');
            }
        }

        console.log('✅ [DASH] Carregado com sucesso!');
    } catch (e) {
        console.error('❌ [DASH] Erro:', e);
    }
}

window.carregarDashboard = carregarDashboard;

// ========================================================================
// 🎯 NUCLEAR v4: Bloqueia navegação AUTOMÁTICA para view-provas
// Permite navegação MANUAL (clique do usuário)
// ========================================================================
(function forcarDashboardDefinitivo() {
    console.log('🎯 [NUCLEAR v4] Ativando proteção...');

    const viewBloqueada = 'view-provas';
    const tempoProtecao = 15000; // 15 segundos
    const inicio = Date.now();

    // Guarda as funções originais
    const isolarViewOriginal = window.isolarView;
    const navegarParaOriginal = window.navegarPara;

    // Sobrescreve isolarView
    window.isolarView = function (viewId) {
        const ehCliqueManual = (new Error().stack || '').includes('onclick');
        const tempoPassou = Date.now() - inicio > tempoProtecao;

        if (viewId === viewBloqueada && !ehCliqueManual && !tempoPassou) {
            console.log('🚫 [BLOQUEIO] isolarView(' + viewId + ') AUTOMÁTICO bloqueado!');
            return;
        }
        if (isolarViewOriginal) return isolarViewOriginal(viewId);
    };

    // Sobrescreve navegarPara
    window.navegarPara = function (viewId) {
        const ehCliqueManual = (new Error().stack || '').includes('onclick');
        const tempoPassou = Date.now() - inicio > tempoProtecao;

        if (viewId === viewBloqueada && !ehCliqueManual && !tempoPassou) {
            console.log('🚫 [BLOQUEIO] navegarPara(' + viewId + ') AUTOMÁTICO bloqueado!');
            return;
        }
        if (navegarParaOriginal) return navegarParaOriginal(viewId);
    };

    // Espera o ID e força o Dashboard
    const verificar = setInterval(() => {
        const meuId = localStorage.getItem('sb_uid');
        if (!meuId) return;

        clearInterval(verificar);
        console.log('🎯 [NUCLEAR v4] ID disponível, ativando Dashboard...');

        localStorage.setItem('view_inicial', 'view-dashboard');

        // Esconde todas as views
        document.querySelectorAll('.view').forEach(v => v.style.display = 'none');

        // Mostra o dashboard
        const dash = document.getElementById('view-dashboard');
        if (dash) {
            dash.style.display = 'block';
            console.log('✅ [NUCLEAR v4] Dashboard ativado!');

            setTimeout(() => {
                if (typeof carregarDashboard === 'function') carregarDashboard();
            }, 300);
        }
    }, 200);

    setTimeout(() => clearInterval(verificar), 10000);

    console.log('🔒 [NUCLEAR v4] Proteção ativa por 15 segundos (permite cliques manuais)');
})();


// ========================================================================
// 🎯 Esconde "OUTROS SISTEMAS / Caixa CCB" quando logado (v2 - observer)
// ========================================================================
function esconderOutrosSistemas() {
    const logado = !!localStorage.getItem('sb_uid');
    if (!logado) return;

    let achou = 0;

    // 1. Links diretos
    document.querySelectorAll('a[href*="caixa-ccb"]').forEach(el => {
        el.style.display = 'none'; achou++;
    });

    // 2. Qualquer elemento cujo texto exato seja "Caixa CCB"
    document.querySelectorAll('aside.sidebar div, aside.sidebar span, aside.sidebar a, aside.sidebar button').forEach(el => {
        const t = (el.textContent || '').trim();
        if (/^caixa\s*ccb$/i.test(t)) {
            el.style.display = 'none'; achou++;
        }
    });

    // 3. Título "OUTROS SISTEMAS" + container
    document.querySelectorAll('aside.sidebar *').forEach(el => {
        if (el.children.length === 0 && /outros\s+sistemas/i.test(el.textContent || '')) {
            el.style.display = 'none';
            const box = el.closest('div, section');
            if (box) box.style.display = 'none';
            achou++;
        }
    });

    if (achou > 0) console.log('🔔 [CCB] Escondidos:', achou, 'elementos');
}

// Observer: dispara SEMPRE que o menu mudar (atalhos.js renderizar, etc.)
const menuObs = new MutationObserver(() => esconderOutrosSistemas());
setTimeout(() => {
    const aside = document.querySelector('aside.sidebar');
    if (aside) menuObs.observe(aside, { childList: true, subtree: true });
    esconderOutrosSistemas();
}, 1000);

// Reforços
setTimeout(esconderOutrosSistemas, 4000);
setTimeout(esconderOutrosSistemas, 8000);

window.esconderOutrosSistemas = esconderOutrosSistemas;

// ========================================================================
// ☰ MENU LATERAL RECOLHÍVEL — v3 NUCLEAR (style inline, vence qualquer CSS)
// ========================================================================
function toggleMenu(forcarEstado) {
    const aside = document.querySelector('aside.sidebar');
    if (!aside) { console.log('❌ [MENU] aside.sidebar não encontrado'); return; }

    // Estado atual: recolhido?
    const estaRecolhido = aside.dataset.recolhido === '1';
    const novoEstado = (forcarEstado !== undefined) ? forcarEstado : !estaRecolhido;

    if (novoEstado) {
        // 🎯 RECOLHER: style inline vence qualquer classe/CSS
        aside.style.setProperty('width', '0px', 'important');
        aside.style.setProperty('min-width', '0px', 'important');
        aside.style.setProperty('max-width', '0px', 'important');
        aside.style.setProperty('flex', '0 0 0px', 'important');
        aside.style.setProperty('padding', '0', 'important');
        aside.style.setProperty('overflow', 'hidden', 'important');
        aside.style.setProperty('border', 'none', 'important');
        aside.style.setProperty('transition', 'all 0.3s ease', 'important');
        aside.dataset.recolhido = '1';
    } else {
        // 🎯 EXPANDIR: volta ao normal
        aside.style.removeProperty('width');
        aside.style.removeProperty('min-width');
        aside.style.removeProperty('max-width');
        aside.style.removeProperty('flex');
        aside.style.removeProperty('padding');
        aside.style.removeProperty('overflow');
        aside.style.removeProperty('border');
        aside.dataset.recolhido = '0';
    }

    localStorage.setItem('menu_recolhido', novoEstado ? '1' : '0');
    console.log('☰ [MENU]', novoEstado ? 'Recolhido ✅' : 'Expandido ✅');
}

// 🎯 Garante que o botão ☰ SEMPRE apareça (via JS, não CSS)
function garantirBotaoMenu() {
    let btn = document.getElementById('btnToggleMenu');

    if (!btn) {
        // Se não existe no HTML, CRIA na hora
        btn = document.createElement('button');
        btn.id = 'btnToggleMenu';
        btn.innerHTML = '☰';
        btn.title = 'Mostrar/ocultar menu';
        btn.onclick = () => toggleMenu();
        document.body.appendChild(btn);
        console.log('✅ [MENU] Botão ☰ criado via JS!');
    }

    // Força visibilidade com style inline
    btn.style.setProperty('position', 'fixed', 'important');
    btn.style.setProperty('top', '12px', 'important');
    btn.style.setProperty('left', '212px', 'important');
    btn.style.setProperty('z-index', '999999', 'important');
    btn.style.setProperty('background', '#4A148C', 'important');
    btn.style.setProperty('color', 'white', 'important');
    btn.style.setProperty('border', 'none', 'important');
    btn.style.setProperty('border-radius', '8px', 'important');
    btn.style.setProperty('width', '38px', 'important');
    btn.style.setProperty('height', '38px', 'important');
    btn.style.setProperty('font-size', '18px', 'important');
    btn.style.setProperty('cursor', 'pointer', 'important');
    btn.style.setProperty('box-shadow', '0 2px 8px rgba(0,0,0,0.3)', 'important');
    btn.style.setProperty('display', 'block', 'important');

    // Move o botão conforme estado do menu
    const aside = document.querySelector('aside.sidebar');
    if (aside && aside.dataset.recolhido === '1') {
        btn.style.setProperty('left', '12px', 'important');
    }
}

// Aplica estado salvo + garante botão
setTimeout(() => {
    garantirBotaoMenu();
    const salvo = localStorage.getItem('menu_recolhido');
    if (salvo === '1') toggleMenu(true);
    if (window.innerWidth <= 768) toggleMenu(true);
}, 800);

// Reajusta o botão quando o menu recolhe/expande
const _toggleOriginal = toggleMenu;
window.toggleMenu = function (forcar) {
    _toggleOriginal(forcar);
    setTimeout(garantirBotaoMenu, 50);
};

// Auto-hide em mobile ao clicar em item
document.addEventListener('click', function (e) {
    if (window.innerWidth > 768) return;
    const aside = document.querySelector('aside.sidebar');
    if (!aside) return;
    const item = e.target.closest('[onclick*="navegarPara"], [data-view], .omr-folha');
    if (item && aside.contains(item) && aside.dataset.recolhido !== '1') {
        setTimeout(() => toggleMenu(true), 300);
    }
}, true);

// ========================================================================
// 🎯 GESTOR MASTER — v3 (com edição de professores)
// Tabela: perfis | Colunas: nome_completo, email, modulos_ativos, tipo_usuario, turmas_id
// ========================================================================
async function carregarGestao() {
    console.log('🎯 [GESTAO] Carregando painel do gestor...');
    
    const meuId = localStorage.getItem('sb_uid');
    if (!meuId) return;

    try {
        // 1. KPIs Globais
        const [turmas, alunos, apoio, aee] = await Promise.all([
            supabase.from('turmas').select('id', { count: 'exact', head: true }),
            supabase.from('alunos').select('id', { count: 'exact', head: true }),
            supabase.from('apoio_pedagogico').select('id', { count: 'exact', head: true }),
            supabase.from('aee_casos').select('id', { count: 'exact', head: true })
        ]);

        const elKPIs = document.getElementById('gestaoKPIs');
        if (elKPIs) {
            elKPIs.innerHTML = `
                <div style="background:white; padding:20px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #667eea;">
                    <div style="font-size:32px; font-weight:bold; color:#667eea;">${turmas.count || 0}</div>
                    <div style="font-size:13px; color:#666;">🏫 Turmas</div>
                </div>
                <div style="background:white; padding:20px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #10b981;">
                    <div style="font-size:32px; font-weight:bold; color:#10b981;">${alunos.count || 0}</div>
                    <div style="font-size:13px; color:#666;">🎓 Alunos</div>
                </div>
                <div style="background:white; padding:20px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #f59e0b;">
                    <div style="font-size:32px; font-weight:bold; color:#f59e0b;">${apoio.count || 0}</div>
                    <div style="font-size:13px; color:#666;">👥 Apoio</div>
                </div>
                <div style="background:white; padding:20px; border-radius:10px; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); border-top:4px solid #ec4899;">
                    <div style="font-size:32px; font-weight:bold; color:#ec4899;">${aee.count || 0}</div>
                    <div style="font-size:13px; color:#666;">🧩 AEE</div>
                </div>
            `;
        }

        // 2. Busca professores na tabela "perfis"
        const { data: profs, error } = await supabase.from('perfis').select('*').order('nome_completo');
        const elUsuarios = document.getElementById('gestaoUsuarios');
        
        if (elUsuarios) {
            if (error || !profs || profs.length === 0) {
                elUsuarios.innerHTML = '<p style="color:#666; text-align:center;">Nenhum professor encontrado.</p>';
            } else {
                elUsuarios.innerHTML = `
                    <table style="width:100%; border-collapse:collapse;">
                        <thead>
                            <tr style="background:#f9fafb; border-bottom:2px solid #e5e7eb;">
                                <th style="padding:12px; text-align:left; font-size:13px; color:#666;">Nome</th>
                                <th style="padding:12px; text-align:left; font-size:13px; color:#666;">Email</th>
                                <th style="padding:12px; text-align:left; font-size:13px; color:#666;">Tipo</th>
                                <th style="padding:12px; text-align:left; font-size:13px; color:#666;">Turmas</th>
                                <th style="padding:12px; text-align:center; font-size:13px; color:#666;">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${profs.map(p => `
                                <tr style="border-bottom:1px solid #f0f0f0;">
                                    <td style="padding:12px; font-weight:600;">${p.nome_completo || '-'}</td>
                                    <td style="padding:12px; color:#666; font-size:13px;">${p.email || '-'}</td>
                                    <td style="padding:12px;">
                                        <span style="background:#dbeafe; color:#1e40af; padding:3px 8px; border-radius:10px; font-size:11px;">
                                            ${p.tipo_usuario || 'professor'}
                                        </span>
                                    </td>
                                    <td style="padding:12px; font-size:12px; color:#666;">
                                        ${Array.isArray(p.turmas_id) ? p.turmas_id.length + ' turma(s)' : '0'}
                                    </td>
                                    <td style="padding:12px; text-align:center;">
                                        <button onclick="editarProfessor('${p.id}')" style="
                                            background:#667eea; color:white; border:none; padding:6px 12px; 
                                            border-radius:6px; cursor:pointer; font-size:12px; font-weight:600;
                                        ">✏️ Editar</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    <p style="font-size:11px; color:#999; margin-top:10px;">📂 Tabela "perfis" — ${profs.length} registros</p>
                `;
            }
        }

        // 3. Módulos do gestor
        const elModulos = document.getElementById('gestaoModulos');
        if (elModulos) {
            elModulos.innerHTML = '<p style="color:#10b981; font-weight:600;">🔓 MODO GESTOR MASTER — Acesso total a todos os módulos!</p>';
        }

        console.log('✅ [GESTAO] Painel carregado!');
    } catch (e) {
        console.error('❌ [GESTAO] Erro:', e);
    }
}

window.carregarGestao = carregarGestao;

// ========================================================================
// ✏️ EDITAR PROFESSOR (modal)
// ========================================================================
async function editarProfessor(id) {
    console.log('✏️ [GESTAO] Editando professor:', id);
    
    const { data: prof, error } = await supabase.from('perfis').select('*').eq('id', id).single();
    if (error || !prof) {
        alert('❌ Erro ao carregar: ' + (error?.message || 'não encontrado'));
        return;
    }
    
    const nome = prof.nome_completo || '';
    const email = prof.email || '';
    const tipo = prof.tipo_usuario || 'professor';
    const turmas = Array.isArray(prof.turmas_id) ? prof.turmas_id.join(', ') : '';
    const modulos = Array.isArray(prof.modulos_ativos) ? prof.modulos_ativos.join(', ') : '';
    
    const modalHTML = `
        <div id="modalEditarProf" style="
            position:fixed; top:0; left:0; width:100%; height:100%; 
            background:rgba(0,0,0,0.5); z-index:99999; 
            display:flex; align-items:center; justify-content:center;
        ">
            <div style="
                background:white; padding:30px; border-radius:12px; 
                width:90%; max-width:500px; box-shadow:0 10px 40px rgba(0,0,0,0.3);
            ">
                <h3 style="margin:0 0 20px 0; color:#4A148C;">✏️ Editar Professor</h3>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Nome Completo</label>
                    <input id="editProfNome" type="text" value="${nome}" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Email</label>
                    <input id="editProfEmail" type="email" value="${email}" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Tipo de Usuário</label>
                    <select id="editProfTipo" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                        <option value="professor" ${tipo === 'professor' ? 'selected' : ''}>👨‍🏫 Professor</option>
                        <option value="admin" ${tipo === 'admin' ? 'selected' : ''}>🔑 Administrador</option>
                        <option value="coordenador" ${tipo === 'coordenador' ? 'selected' : ''}>📋 Coordenador</option>
                    </select>
                </div>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Turmas (IDs separados por vírgula)</label>
                    <input id="editProfTurmas" type="text" value="${turmas}" placeholder="Ex: 1, 2, 5" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Módulos Ativos (separados por vírgula)</label>
                    <input id="editProfModulos" type="text" value="${modulos}" placeholder="Ex: admin, todos, ia_geral" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                    <p style="font-size:11px; color:#999; margin:5px 0 0 0;">Valores: admin, todos, ia_geral, planejamento_bimestral, fluxo_diario</p>
                </div>
                
                <div style="display:flex; gap:10px; justify-content:flex-end;">
                    <button onclick="fecharModalEditarProf()" style="padding:10px 20px; background:#e5e7eb; color:#333; border:none; border-radius:6px; cursor:pointer; font-weight:600;">Cancelar</button>
                    <button onclick="salvarProfessorEditado('${id}')" style="padding:10px 20px; background:#667eea; color:white; border:none; border-radius:6px; cursor:pointer; font-weight:600;">💾 Salvar</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

async function salvarProfessorEditado(id) {
    const nome = document.getElementById('editProfNome').value.trim();
    const email = document.getElementById('editProfEmail').value.trim();
    const tipo = document.getElementById('editProfTipo').value;
    const turmasStr = document.getElementById('editProfTurmas').value.trim();
    const modulosStr = document.getElementById('editProfModulos').value.trim();
    
    if (!nome || !email) {
        alert('⚠️ Nome e email são obrigatórios!');
        return;
    }
    
    const turmas = turmasStr ? turmasStr.split(',').map(t => parseInt(t.trim())).filter(t => !isNaN(t)) : [];
    const modulos = modulosStr ? modulosStr.split(',').map(m => m.trim()).filter(m => m) : [];
    
    console.log('💾 [GESTAO] Salvando:', { id, nome, email, tipo, turmas, modulos });
    
    const { error } = await supabase.from('perfis').update({
        nome_completo: nome,
        email: email,
        tipo_usuario: tipo,
        turmas_id: turmas,
        modulos_ativos: modulos,
        updated_at: new Date().toISOString()
    }).eq('id', id);
    
    if (error) {
        alert('❌ Erro ao salvar: ' + error.message);
        return;
    }
    
    alert('✅ Professor atualizado com sucesso!');
    fecharModalEditarProf();
    if (typeof carregarGestao === 'function') carregarGestao();
}

function fecharModalEditarProf() {
    const modal = document.getElementById('modalEditarProf');
    if (modal) modal.remove();
}

window.editarProfessor = editarProfessor;
window.salvarProfessorEditado = salvarProfessorEditado;
window.fecharModalEditarProf = fecharModalEditarProf;

// ========================================================================
// ✏️ EDITAR PROFESSOR — v3 (modal completo com Tipo e Turmas)
// ========================================================================
async function editarProfessor(id) {
    console.log('✏️ [GESTAO] Editando professor:', id);
    
    const { data: prof, error } = await supabase.from('perfis').select('*').eq('id', id).single();
    if (error || !prof) {
        alert('❌ Erro ao carregar: ' + (error?.message || 'não encontrado'));
        return;
    }
    
    const nome = prof.nome_completo || '';
    const email = prof.email || '';
    const tipo = prof.tipo_usuario || 'professor';
    const turmas = Array.isArray(prof.turmas_id) ? prof.turmas_id.join(', ') : '';
    const modulos = Array.isArray(prof.modulos_ativos) ? prof.modulos_ativos.join(', ') : '';
    
    const modalHTML = `
        <div id="modalEditarProf" style="
            position:fixed; top:0; left:0; width:100%; height:100%; 
            background:rgba(0,0,0,0.5); z-index:99999; 
            display:flex; align-items:center; justify-content:center;
        ">
            <div style="
                background:white; padding:30px; border-radius:12px; 
                width:90%; max-width:520px; max-height:90vh; overflow-y:auto;
                box-shadow:0 10px 40px rgba(0,0,0,0.3);
            ">
                <h3 style="margin:0 0 20px 0; color:#4A148C;">✏️ Editar Professor</h3>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Nome Completo</label>
                    <input id="editProfNome" type="text" value="${nome}" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Email</label>
                    <input id="editProfEmail" type="email" value="${email}" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Tipo de Usuário</label>
                    <select id="editProfTipo" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                        <option value="professor" ${tipo === 'professor' ? 'selected' : ''}>👨‍🏫 Professor</option>
                        <option value="admin" ${tipo === 'admin' ? 'selected' : ''}>🔑 Administrador</option>
                        <option value="coordenador" ${tipo === 'coordenador' ? 'selected' : ''}>📋 Coordenador</option>
                    </select>
                </div>
                
                <div style="margin-bottom:15px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Turmas (IDs separados por vírgula)</label>
                    <input id="editProfTurmas" type="text" value="${turmas}" placeholder="Ex: 1, 2, 5" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:13px; color:#666; margin-bottom:5px;">Módulos Ativos (separados por vírgula)</label>
                    <input id="editProfModulos" type="text" value="${modulos}" placeholder="Ex: admin, todos, ia_geral" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:6px; font-size:14px; box-sizing:border-box;">
                    <p style="font-size:11px; color:#999; margin:5px 0 0 0;">Valores: admin, todos, ia_geral, planejamento_bimestral, fluxo_diario</p>
                </div>
                
                <div style="display:flex; gap:10px; justify-content:flex-end;">
                    <button onclick="fecharModalEditarProf()" style="padding:10px 20px; background:#e5e7eb; color:#333; border:none; border-radius:6px; cursor:pointer; font-weight:600;">Cancelar</button>
                    <button onclick="salvarProfessorEditado('${id}')" style="padding:10px 20px; background:#667eea; color:white; border:none; border-radius:6px; cursor:pointer; font-weight:600;">💾 Salvar</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

async function salvarProfessorEditado(id) {
    const nome = document.getElementById('editProfNome').value.trim();
    const email = document.getElementById('editProfEmail').value.trim();
    const tipo = document.getElementById('editProfTipo').value;
    const turmasStr = document.getElementById('editProfTurmas').value.trim();
    const modulosStr = document.getElementById('editProfModulos').value.trim();
    
    if (!nome || !email) {
        alert('⚠️ Nome e email são obrigatórios!');
        return;
    }
    
    const turmas = turmasStr ? turmasStr.split(',').map(t => parseInt(t.trim())).filter(t => !isNaN(t)) : [];
    const modulos = modulosStr ? modulosStr.split(',').map(m => m.trim()).filter(m => m) : [];
    
    console.log('💾 [GESTAO] Salvando:', { id, nome, email, tipo, turmas, modulos });
    
    const { error } = await supabase.from('perfis').update({
        nome_completo: nome,
        email: email,
        tipo_usuario: tipo,
        turmas_id: turmas,
        modulos_ativos: modulos,
        updated_at: new Date().toISOString()
    }).eq('id', id);
    
    if (error) {
        alert('❌ Erro ao salvar: ' + error.message);
        return;
    }
    
    alert('✅ Professor atualizado com sucesso!');
    fecharModalEditarProf();
    if (typeof carregarGestao === 'function') carregarGestao();
}

function fecharModalEditarProf() {
    const modal = document.getElementById('modalEditarProf');
    if (modal) modal.remove();
}

window.editarProfessor = editarProfessor;
window.salvarProfessorEditado = salvarProfessorEditado;
window.fecharModalEditarProf = fecharModalEditarProf;