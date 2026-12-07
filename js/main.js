// ========================================================================
// 🔄 NAVEGAÇÃO GLOBAL DO SISTEMA (CORRIGIDA)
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
    
    // Carrega dados específicos de algumas views
    if (viewId === 'view-gestao' && typeof carregarListaUsuarios === 'function') {
        carregarListaUsuarios();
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
// 📥 HERDAR DADOS DO PLANEJAMENTO ANUAL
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
            const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
            setVal('inpDisciplinaBimestral', planAnual.disciplina || 'Matemática');
            setVal('txtObjetivosBimestral', planAnual.objetivos_gerais);
            setVal('txtMetodologiaBimestral', planAnual.metodologia_anual);
            setVal('txtRecursosBimestral', planAnual.recursos_permanentes);
            setVal('txtProjetosBimestral', planAnual.projetos);
            setVal('txtAvaliacaoBimestral', planAnual.avaliacao_anual);
            setVal('inpMetaAprovacaoBim', planAnual.meta_aprovacao || 70);
            setVal('inpMetaParticipacaoBim', planAnual.meta_participacao || 80);
            console.log('✅ [BIMESTRAL] Dados herdados do Anual');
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
            } catch (e) {}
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

document.addEventListener('change', function(e) {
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
    try { aeIdsArray = JSON.parse(aeIdsJson); } catch (e) {}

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
// ⚡ TELA HOJE — FLUXO DIÁRIO
// ========================================================================
async function carregarTelaHoje() {
    console.log('📅 [DIÁRIO] Abrindo Tela Hoje...');
    const professorId = getUsuarioLogadoId();
    
    const regData = document.getElementById('regData');
    const regTurma = document.getElementById('regTurma');
    
    if (regData) regData.value = new Date().toISOString().split('T')[0];

    if (regTurma) {
        regTurma.innerHTML = '<option value="">⏳ Carregando turmas...</option>';
        try {
            if (typeof carregarTurmasPermitidas === 'function') {
                await carregarTurmasPermitidas('regTurma');
            }
            if (regTurma.options.length <= 1) {
                const email = localStorage.getItem('sb_email');
                const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(email)}`);
                const resultado = await response.json();
                regTurma.innerHTML = '<option value="">-- Selecione a turma --</option>';
                if (resultado.sucesso && resultado.turmas) {
                    resultado.turmas.forEach(turma => {
                        regTurma.innerHTML += `<option value="${turma.id}">${turma.nome}</option>`;
                    });
                }
            }
            
            const total = Array.from(regTurma.options).filter(o => o.value).length;
            const stat = document.getElementById('statTurmasAtivas');
            if (stat) stat.textContent = total;

            regTurma.onchange = carregarAEsDiarioPorTurma;
        } catch (e) {
            console.error('❌ [DIÁRIO] Erro ao carregar turmas:', e);
        }
    }

    if (professorId) {
        if (typeof carregarResumoSemana === 'function') carregarResumoSemana(professorId);
        if (typeof carregarUltimosRegistros === 'function') carregarUltimosRegistros(professorId);
    }
}

async function carregarAEsDiarioPorTurma() {
    console.log('🔍 [DIÁRIO] Buscando AEs para a turma selecionada...');
    
    const regTurma = document.getElementById('regTurma');
    const container = document.getElementById('regAEContainer');
    const professorId = getUsuarioLogadoId();
    const turmaId = parseInt(regTurma.value);

    const campoHabilidades = document.getElementById('regHabilidades');
    const campoObjetivos = document.getElementById('regObjetivos');
    const campoConteudo = document.getElementById('regConteudo');
    const hiddenField = document.getElementById('regAEsSelecionadas');
    
    if (campoHabilidades) campoHabilidades.value = '';
    if (campoObjetivos) campoObjetivos.value = '';
    if (campoConteudo) campoConteudo.value = '';
    if (hiddenField) hiddenField.value = '[]';

    if (!turmaId || !professorId) {
        container.innerHTML = '<p style="color: #888; text-align: center; font-size: 13px;">Selecione a turma acima...</p>';
        return;
    }

    container.innerHTML = '<p style="color: #4f46e5; text-align: center; font-size: 13px;">⏳ Buscando planejamento...</p>';

    try {
        const { data: planejamento, error: errPlan } = await supabase
            .from('planejamentos')
            .select('aprendizagens_essenciais')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (errPlan || !planejamento || !planejamento.aprendizagens_essenciais) {
            container.innerHTML = `<div style="text-align: center; padding: 10px;">
                <p style="color: #dc3545; font-size: 13px; font-weight: bold;">⚠️ Nenhum planejamento encontrado!</p>
                <p style="color: #666; font-size: 12px;">Vá em "Planejamento Bimestral", selecione esta turma e salve um planejamento primeiro.</p>
            </div>`;
            return;
        }

        let aesMarcadas = [];
        try { aesMarcadas = JSON.parse(planejamento.aprendizagens_essenciais); } catch (e) {}

        const ids = aesMarcadas.map(a => parseInt(a.id)).filter(Boolean);

        if (!ids.length) {
            container.innerHTML = '<p style="color: #f59e0b; text-align: center; font-size: 13px;">⚠️ Planejamento existe, mas nenhuma AE foi marcada nele.</p>';
            return;
        }

        const { data: aes, error: errAEs } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, habilidade_bncc, escopo_resumido')
            .in('id', ids)
            .order('codigo', { ascending: true });

        if (errAEs || !aes) {
            container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro ao carregar AEs.</p>';
            return;
        }

        container.innerHTML = aes.map(ae => `
            <div style="display: flex; align-items: flex-start; margin-bottom: 6px; padding: 4px 0;">
                <input type="checkbox" class="ae-diario-check" value="${ae.id}" 
                       data-bncc="${ae.habilidade_bncc || ''}" 
                       data-titulo="${ae.titulo || ''}" 
                       data-escopo="${ae.escopo_resumido || ''}" 
                       onchange="atualizarCamposDiario()" 
                       style="margin: 2px 8px 0 0; flex-shrink: 0; cursor: pointer; width: 16px; height: 16px;">
                <span style="font-size: 12px; color: #1f2937; line-height: 1.3;">
                    <strong style="color: #4f46e5;">${ae.codigo}</strong> — ${ae.titulo}
                </span>
            </div>
        `).join('');
        
    } catch (e) {
        console.error('❌ [DIÁRIO] Erro crítico:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro de conexão.</p>';
    }
}

function atualizarCamposDiario() {
    const checks = document.querySelectorAll('.ae-diario-check:checked');
    const hiddenField = document.getElementById('regAEsSelecionadas');
    
    let bnccs = [], titulos = [], escopos = [], ids = [];

    checks.forEach(chk => {
        ids.push(chk.value);
        if (chk.dataset.bncc) bnccs.push(chk.dataset.bncc);
        if (chk.dataset.titulo) titulos.push(chk.dataset.titulo);
        if (chk.dataset.escopo) escopos.push(chk.dataset.escopo);
    });

    if (hiddenField) hiddenField.value = JSON.stringify(ids);

    const campoHabilidades = document.getElementById('regHabilidades');
    const campoObjetivos = document.getElementById('regObjetivos');
    const campoConteudo = document.getElementById('regConteudo');

    if (campoHabilidades) campoHabilidades.value = bnccs.join(', ');
    if (campoObjetivos && !campoObjetivos.value) campoObjetivos.value = titulos.length > 0 ? '- ' + titulos.join('\n- ') : '';
    if (campoConteudo && !campoConteudo.value) campoConteudo.value = escopos.length > 0 ? '- ' + escopos.join('\n- ') : '';
}

async function salvarRegistroRapido() {
    const professorId = getUsuarioLogadoId();
    const data = document.getElementById('regData').value;
    const turmaId = parseInt(document.getElementById('regTurma').value);
    const numeroAula = parseInt(document.getElementById('regNumeroAula').value) || 1;
    const aeIdsJson = document.getElementById('regAEsSelecionadas').value;
    const status = document.querySelector('input[name="statusAula"]:checked')?.value || 'registrado';

    if (!data || !turmaId) {
        toast('Preencha a data e a turma!', 'error');
        return;
    }

    try {
        const { error } = await supabase.from('registro_aula').insert([{
            professor_id: professorId,
            turma_id: turmaId,
            data_aula: data,
            numero_aula: numeroAula,
            ae_ids: JSON.parse(aeIdsJson),
            conteudo_trabalhado: document.getElementById('regConteudo').value,
            objetivos: document.getElementById('regObjetivos').value,
            recursos_utilizados: document.getElementById('regMetodologia').value + (document.getElementById('regRecursos').value ? ' | Recursos: ' + document.getElementById('regRecursos').value : ''),
            total_alunos: parseInt(document.getElementById('regTotalAlunos').value) || 0,
            alunos_presentes: parseInt(document.getElementById('regPresentes').value) || 0,
            alunos_ausentes: parseInt(document.getElementById('regAusentes').value) || 0,
            dificuldades_observadas: document.getElementById('regDificuldades').value,
            encaminhamentos: document.getElementById('regEncaminhamentos').value,
            status: status,
            created_at: new Date().toISOString()
        }]);

        if (error) throw error;

        toast('✅ Registro de aula salvo com sucesso!', 'success');
        
        document.querySelectorAll('.ae-diario-check').forEach(c => c.checked = false);
        const limpar = (id) => { const el = document.getElementById(id); if (el) el.value = ''; };
        limpar('regHabilidades');
        limpar('regObjetivos');
        limpar('regConteudo');
        limpar('regDificuldades');
        limpar('regEncaminhamentos');
        limpar('regAEsSelecionadas');
        
        if (typeof carregarResumoSemana === 'function') carregarResumoSemana(professorId);
        if (typeof carregarUltimosRegistros === 'function') carregarUltimosRegistros(professorId);

    } catch (e) {
        console.error('Erro ao salvar:', e);
        toast('Erro ao registrar: ' + e.message, 'error');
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
    if (passoTexto) passoTexto.innerText = `Passo ${passoAtual} de 5: ${titulos[passoAtual-1]}`;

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
            .select('id, codigo, titulo, escopo_resumido, unidade_tematica')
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

function atualizarAEsWizard() {
    const checks = document.querySelectorAll('.ae-wizard-check:checked');
    const ids = Array.from(checks).map(c => parseInt(c.value));
    const hidden = document.getElementById('w_ae_ids');
    if (hidden) hidden.value = JSON.stringify(ids);
    
    const descritivos = Array.from(checks).map(c => `• ${c.dataset.codigo}: ${c.dataset.titulo}`).join('\n');
    const objetos = Array.from(checks).map(c => `• ${c.dataset.codigo}: ${c.dataset.objeto || 'Não informado'}`).join('\n');
    
    const descEl = document.getElementById('w_descritivo');
    const objEl = document.getElementById('w_objeto');
    const contEl = document.getElementById('contadorAEsWizard');
    
    if (descEl) descEl.value = descritivos;
    if (objEl) objEl.value = objetos;
    if (contEl) contEl.textContent = `${ids.length} selecionada${ids.length !== 1 ? 's' : ''}`;
}

function marcarTodasAEsWizard() {
    document.querySelectorAll('.ae-wizard-check').forEach(c => c.checked = true);
    atualizarAEsWizard();
}

function desmarcarTodasAEsWizard() {
    document.querySelectorAll('.ae-wizard-check').forEach(c => c.checked = false);
    atualizarAEsWizard();
}

async function verificarNEETurma(turmaId) {
    try {
        const { data: perfis, error } = await supabase
            .from('perfis_nee')
            .select('id, aluno_nome, tipo_nee, nivel_suporte, estrategias_preferenciais')
            .eq('turma_id', turmaId);
        
        if (error) throw error;
        
        perfisNEETurma = perfis || [];
        
        const avisoNEE = document.getElementById('avisoNEE');
        const textoNEE = document.getElementById('textoNEE');
        const detalhesNEE = document.getElementById('detalhesNEE');
        
        if (perfisNEETurma.length > 0) {
            if (avisoNEE) avisoNEE.style.display = 'block';
            if (textoNEE) textoNEE.textContent = `Esta turma possui ${perfisNEETurma.length} aluno(s) com NEE cadastrado(s).`;
            
            const detalhes = perfisNEETurma.map(p => 
                `• ${p.aluno_nome || 'Aluno'}: ${p.tipo_nee} (Nível ${p.nivel_suporte})`
            ).join('<br>');
            
            if (detalhesNEE) {
                detalhesNEE.innerHTML = `<strong>Perfis detectados:</strong><br>${detalhes}`;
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

// IA: Sugerir Estratégias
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
    
    if (resultadoDiv) resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA pensando...</p>';
    
    const prompt = `Você é um especialista em didática de Matemática para Ensino Fundamental.
Sugira 3 estratégias de ensino para esta aula:

Habilidades: ${aesTexto}
Material disponível: ${material || 'Não especificado'}
Estratégias já pensadas: ${estrategias || 'Nenhuma'}

Responda em formato de lista, cada estratégia com 2-3 linhas, em português.`;

    try {
        // Tenta usar a função de IA do sistema
        if (typeof chamarIA === 'function') {
            const resposta = await chamarIA(prompt);
            if (resultadoDiv) {
                resultadoDiv.innerHTML = `<div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border-left: 4px solid #10b981; font-size: 13px; white-space: pre-wrap;">${resposta}</div>
                <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('estrategias')">✅ Usar esta sugestão</button>`;
            }
        } else {
            // Fallback: backend de IA
            const response = await fetch('https://omr-backend-laboratorio.onrender.com/api/ia/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mensagem: prompt })
            });
            const data = await response.json();
            const texto = data.resposta || data.message || JSON.stringify(data);
            if (resultadoDiv) {
                resultadoDiv.innerHTML = `<div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border-left: 4px solid #10b981; font-size: 13px; white-space: pre-wrap;">${texto}</div>
                <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('estrategias')">✅ Usar esta sugestão</button>`;
            }
        }
    } catch (e) {
        if (resultadoDiv) resultadoDiv.innerHTML = `<p style="color: #dc3545;">Erro: ${e.message}</p>`;
    }
}

// IA: Sugerir Adaptação NEE
async function sugerirAdaptacaoIA() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids')?.value || '[]');
    const resultadoDiv = document.getElementById('resultadoIAAdaptacao');
    
    if (perfisNEETurma.length === 0) {
        toast('Nenhum aluno com NEE detectado nesta turma.', 'info');
        return;
    }
    
    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo} - ${ae.titulo}`)
        .join('; ');
    
    const perfisTexto = perfisNEETurma.map(p => 
        `${p.aluno_nome || 'Aluno'}: ${p.tipo_nee} (Nível ${p.nivel_suporte}) - Estratégias: ${p.estrategias_preferenciais || 'não informadas'}`
    ).join('\n');
    
    if (resultadoDiv) resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA analisando perfis NEE...</p>';
    
    const prompt = `Você é especialista em educação inclusiva. Sugira adaptações para esta aula:

Habilidades trabalhadas: ${aesTexto}

Alunos com NEE na turma:
${perfisTexto}

Para cada aluno, sugira:
1. Adaptação específica da atividade
2. Estratégia de apoio
3. Material complementar se necessário

Responda em português, formato de lista.`;

    try {
        if (typeof chamarIA === 'function') {
            const resposta = await chamarIA(prompt);
            if (resultadoDiv) {
                resultadoDiv.innerHTML = `<div style="background: #fef3c7; padding: 10px; border-radius: 6px; border-left: 4px solid #f59e0b; font-size: 13px; white-space: pre-wrap;">${resposta}</div>
                <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('adaptacao')">✅ Usar esta sugestão</button>`;
            }
        } else {
            const response = await fetch('https://omr-backend-laboratorio.onrender.com/api/ia/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mensagem: prompt })
            });
            const data = await response.json();
            const texto = data.resposta || data.message || JSON.stringify(data);
            if (resultadoDiv) {
                resultadoDiv.innerHTML = `<div style="background: #fef3c7; padding: 10px; border-radius: 6px; border-left: 4px solid #f59e0b; font-size: 13px; white-space: pre-wrap;">${texto}</div>
                <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('adaptacao')">✅ Usar esta sugestão</button>`;
            }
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

// Resumo final + botões flutuantes
function gerarResumoFinal() {
    console.log('=== INÍCIO gerarResumoFinal ===');
    
    const resumoDiv = document.getElementById('resumoFinal');
    if (!resumoDiv) { console.error('❌ resumoFinal não encontrado!'); return; }
    
    function pegarValor(id) {
        const el = document.getElementById(id);
        return el ? (el.value || '-') : '-';
    }
    
    const data = pegarValor('w_data');
    const estrategias = pegarValor('w_estrategias');
    const avaliacao = pegarValor('w_avaliacao');
    const tipoAval = pegarValor('w_tipo_avaliacao');
    const adaptacao = pegarValor('w_adaptacao');
    const materialDetalhe = pegarValor('w_material_detalhe');
    const aeIdsRaw = pegarValor('w_ae_ids');
    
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
    
    resumoDiv.innerHTML = `
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>📅 Data:</strong> ${data}</div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>🎯 Habilidades (AEs):</strong>${aesHTML}</div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>📚 Material:</strong> ${materialFinal}</div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>🛠️ Estratégias:</strong><br><span style="white-space:pre-wrap;">${estrategias}</span></div>
        <div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;"><strong>✅ Avaliação:</strong> ${avaliacao} <em>(${tipoAval})</em></div>
        <div style="margin-bottom:12px;"><strong>🧩 Adaptação NEE:</strong><br><span style="white-space:pre-wrap;">${adaptacao}</span></div>
    `;
    
    // Cria botões flutuantes (os do HTML foram escondidos pelo atualizarInterfaceWizard)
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
            b.style.cssText = `padding:14px 28px;font-weight:bold;font-size:15px;border:none;border-radius:6px;cursor:pointer;background:${bg};color:white;`;
            container.appendChild(b);
        };

        criar('💾 Salvar Aula', '#10b981', salvarAulaFinal);
        criar('📋 Copiar p/ Planilha', '#3b82f6', copiarParaPlanilha);
        criar('🔄 Novo Planejamento', '#6b7280', novoPlanejamento);

        viewAula.appendChild(container);
    }

    console.log('✅ Resumo + botões gerados');
    console.log('=== FIM gerarResumoFinal ===');
}

// Salvar aula final
async function salvarAulaFinal() {
    console.log('💾 [AULA] Salvando...');
    
    const pegar = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };
    
    const turmaId = parseInt(pegar('w_turma'));
    const data = pegar('w_data');
    const bimestre = parseInt(pegar('w_bimestre'));
    const aeIdsRaw = pegar('w_ae_ids');
    const estrategias = pegar('w_estrategias') || '';
    const avaliacao = pegar('w_avaliacao') || '';
    const tipoAval = pegar('w_tipo_avaliacao') || '';
    const adaptacao = pegar('w_adaptacao') || '';
    const materialDetalhe = pegar('w_material_detalhe') || '';
    const descritivo = pegar('w_descritivo') || '';
    const objeto = pegar('w_objeto') || '';
    
    const professorId = getUsuarioLogadoId();
    
    if (!turmaId || !data || !bimestre) {
        toast('Preencha turma, data e bimestre!', 'error');
        return;
    }
    if (!professorId) {
        toast('Erro: usuário não identificado!', 'error');
        return;
    }
    
    let aeIds = [];
    try { aeIds = JSON.parse(aeIdsRaw || '[]'); } catch (e) {}
    
    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo} - ${ae.titulo}`)
        .join('; ');
    
    const matCheck = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value).join(', ');
    
    const dados = {
        professor_id: professorId,
        turma_id: turmaId,
        data: data,
        bimestre: bimestre,
        numero_aula: 1,
        ae_id: aeIds[0] || null,
        habilidades: aesTexto,
        objetivos: descritivo,
        conteudo: objeto,
        estrategias_recursos: estrategias,
        material_didatico: `${matCheck} ${materialDetalhe}`.trim(),
        atividade_avaliativa: avaliacao,
        tipo: tipoAval,
        adaptacao_nee: adaptacao,
        status: 'confirmado'
    };
    
    console.log('💾 Dados a salvar:', dados);
    
    try {
        const { data: existente } = await supabase
            .from('plano_aula')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('data', data)
            .maybeSingle();
        
        let response;
        if (existente) {
            console.log('✏️ Atualizando aula existente:', existente.id);
            response = await supabase
                .from('plano_aula')
                .update(dados)
                .eq('id', existente.id)
                .select();
        } else {
            console.log('➕ Criando nova aula');
            response = await supabase
                .from('plano_aula')
                .insert([dados])
                .select();
        }
        
        if (response.error) throw response.error;
        
        toast('✅ Aula salva com sucesso!', 'success');
        
    } catch (e) {
        console.error('❌ Erro ao salvar:', e);
        toast('Erro ao salvar: ' + e.message, 'error');
    }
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
// 🚀 INICIALIZAÇÃO SEGURA
// ========================================================================
document.addEventListener('DOMContentLoaded', function() {
    console.log("🟢 Página carregada. Iniciando sistema...");
});