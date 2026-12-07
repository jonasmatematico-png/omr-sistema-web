// ========================================================================
// 🔄 NAVEGAÇÃO GLOBAL DO SISTEMA
// ========================================================================
function navegarPara(viewId, btn) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    if (btn) btn.classList.add('active');
    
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
    
    // 1. Busca o Planejamento Anual para herdar os campos
    await carregarDadosDoAnual(turmaId, anoLetivo, professorId);
    
    // 2. Carrega as AEs com lógica de cascata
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
            document.getElementById('inpDisciplinaBimestral').value = planAnual.disciplina || 'Matemática';
            document.getElementById('txtObjetivosBimestral').value = planAnual.objetivos_gerais || '';
            document.getElementById('txtMetodologiaBimestral').value = planAnual.metodologia_anual || '';
            document.getElementById('txtRecursosBimestral').value = planAnual.recursos_permanentes || '';
            document.getElementById('txtProjetosBimestral').value = planAnual.projetos || '';
            document.getElementById('txtAvaliacaoBimestral').value = planAnual.avaliacao_anual || '';
            document.getElementById('inpMetaAprovacaoBim').value = planAnual.meta_aprovacao || 70;
            document.getElementById('inpMetaParticipacaoBim').value = planAnual.meta_participacao || 80;
            console.log('✅ [BIMESTRAL] Dados herdados do Anual');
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
        // Descobre o ano escolar da turma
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
        
        // Mostra filtros de bimestres anteriores (se bimestre > 1)
        if (bimestre > 1) {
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
        } else {
            filtroDiv.style.display = 'none';
        }
        
        // Busca as AEs
        await atualizarAEsBimestral();
        
    } catch (e) {
        console.error('❌ Erro ao carregar AEs:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro de conexão.</p>';
    }
}

// ========================================================================
// 🔄 ATUALIZAR AEs (CHAMADO AO MARCAR/DESMARCAR BIMESTRES ANTERIORES)
// ========================================================================
async function atualizarAEsBimestral() {
    const turmaId = parseInt(document.getElementById('selTurmaPlanejamento').value);
    const anoLetivo = parseInt(document.getElementById('selAnoPlanejamento').value);
    const bimestre = parseInt(document.getElementById('selBimestrePlanejamento').value);
    const professorId = getUsuarioLogadoId();
    const container = document.getElementById('listaAEsPlanejamento');
    
    if (!turmaId || !anoLetivo || !bimestre) return;
    
    try {
        // Descobre ano escolar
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
        
        // Monta lista de bimestres a buscar
        const bimestresParaBuscar = [bimestre];
        document.querySelectorAll('.chk-bim-anterior:checked').forEach(chk => {
            bimestresParaBuscar.push(parseInt(chk.value));
        });
        
        container.innerHTML = '<p style="text-align: center; color: #4f46e5;">⏳ Carregando AEs...</p>';
        
        // Busca AEs de todos os bimestres selecionados
        const { data: aes, error } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, unidade_tematica, habilidade_bncc, escopo_resumido, prioridade_saeb, bimestre')
            .eq('ano', anoEscolar)
            .in('bimestre', bimestresParaBuscar)
            .order('bimestre', { ascending: true })
            .then(() => supabase
                .from('aprendizagens_essenciais')
                .select('id, codigo, titulo, unidade_tematica, habilidade_bncc, escopo_resumido, prioridade_saeb, bimestre')
                .eq('ano', anoEscolar)
                .in('bimestre', bimestresParaBuscar)
                .order('codigo', { ascending: true })
            );
        
        // Versão simplificada (sem then duplo):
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
        
        // Busca planejamento existente para marcar AEs salvas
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
            document.getElementById('obsPlanejamento').value = planExistente.observacoes;
        }
        
        // Agrupa por bimestre e unidade temática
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
    document.getElementById('regAEsSelecionadasBimestral').value = JSON.stringify(ids);
    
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

// Adiciona listener para atualizar contador quando marcar/desmarcar
document.addEventListener('change', function(e) {
    if (e.target.classList.contains('ae-checkbox')) {
        atualizarContadorAEsBimestral();
    }
});

// ========================================================================
// 💾 SALVAR PLANEJAMENTO BIMESTRAL (ATUALIZADO)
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
    
    // Pega as AEs marcadas
    const checkboxes = document.querySelectorAll('.ae-checkbox:checked');
    const aesMarcadas = Array.from(checkboxes).map(cb => ({
        id: parseInt(cb.value),
        codigo: cb.dataset.codigo
    }));
    
    if (aesMarcadas.length === 0 && status === 'finalizado') {
        toast('Selecione pelo menos uma AE para finalizar!', 'error');
        return;
    }
    
    // Dados do Bimestral (incluindo campos herdados do Anual)
    const dadosPlanejamento = {
        professor_id: professorId,
        turma_id: turmaId,
        ano_letivo: ano,
        bimestre: bimestre,
        disciplina: document.getElementById('inpDisciplinaBimestral').value,
        objetivos_gerais: document.getElementById('txtObjetivosBimestral').value,
        metodologia: document.getElementById('txtMetodologiaBimestral').value,
        recursos: document.getElementById('txtRecursosBimestral').value,
        projetos: document.getElementById('txtProjetosBimestral').value,
        avaliacao: document.getElementById('txtAvaliacaoBimestral').value,
        meta_aprovacao: parseFloat(document.getElementById('inpMetaAprovacaoBim').value) || 70,
        meta_participacao: parseFloat(document.getElementById('inpMetaParticipacaoBim').value) || 80,
        aprendizagens_essenciais: JSON.stringify(aesMarcadas),
        observacoes: document.getElementById('obsPlanejamento').value || '',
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
// 📄 GERAR PDF DO PLANEJAMENTO BIMESTRAL
// ========================================================================
async function gerarPDFPlanejamento() {
    const selTurma = document.getElementById('selTurmaPlanejamento');
    const selAno = document.getElementById('selAnoPlanejamento');
    const selBimestre = document.getElementById('selBimestrePlanejamento');
    const obs = document.getElementById('obsPlanejamento');
    
    const turmaId = parseInt(selTurma.value);
    const ano = parseInt(selAno.value);
    const bimestre = parseInt(selBimestre.value);
    const emailProfessor = localStorage.getItem('sb_email') || '____________________';
    
    if (!turmaId || !ano || !bimestre) {
        toast('Selecione turma, ano e bimestre!', 'error');
        return;
    }
    
    const checkboxes = document.querySelectorAll('.ae-checkbox:checked');
    const aesMarcadas = Array.from(checkboxes).map(cb => ({
        id: parseInt(cb.value),
        codigo: cb.dataset.codigo
    }));
    
    if (aesMarcadas.length === 0) {
        toast('Selecione pelo menos uma AE!', 'error');
        return;
    }
    
    const idsAEs = aesMarcadas.map(a => a.id);
    const { data: aesDetalhes, error } = await supabase
        .from('aprendizagens_essenciais')
        .select('*')
        .in('id', idsAEs)
        .order('codigo', { ascending: true });
    
    if (error || !aesDetalhes) {
        toast('Erro ao carregar detalhes das AEs', 'error');
        return;
    }
    
    const { data: turmaData } = await supabase
        .from('turmas')
        .select('nome, ano, serie')
        .eq('id', turmaId)
        .single();
    
    const nomeTurma = turmaData ? `${turmaData.serie || turmaData.ano}º ${turmaData.nome}` : `Turma ${turmaId}`;
    const bimestreTexto = ['1º', '2º', '3º', '4º'][bimestre - 1] + ' Bimestre';
    const dataHoje = new Date().toLocaleDateString('pt-BR');
    
    const agrupadas = {};
    aesDetalhes.forEach(ae => {
        const tema = ae.unidade_tematica || 'Outros';
        if (!agrupadas[tema]) agrupadas[tema] = [];
        agrupadas[tema].push(ae);
    });
    
    let html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
    <title>Planejamento Bimestral - ${bimestreTexto} ${ano}</title>
    <style>
        @page { size: A4 landscape; margin: 15mm; }
        * { box-sizing: border-box; }
        body { font-family: 'Times New Roman', serif; color: #000; margin: 0; padding: 0; background: white; }
        .container { max-width: 100%; margin: 0 auto; }
        .header { text-align: center; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 20px; }
        .header h2 { margin: 0; font-size: 13px; letter-spacing: 1px; }
        .header h3 { margin: 6px 0; font-size: 16px; font-weight: bold; }
        .header p { margin: 10px 0 0 0; font-size: 17px; font-weight: bold; }
        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
        .info-table td { padding: 8px 10px; border: 1px solid #000; }
        .section-title { color: #4f46e5; border-bottom: 2px solid #4f46e5; padding-bottom: 5px; margin-top: 20px; margin-bottom: 12px; font-size: 15px; }
        .tema-title { margin-top: 15px; margin-bottom: 8px; color: #008080; font-size: 13px; font-weight: bold; page-break-after: avoid; }
        .ae-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11px; page-break-inside: auto; }
        .ae-table tr { page-break-inside: avoid; }
        .ae-table th { border: 1px solid #000; padding: 6px 8px; text-align: left; background: #f0f0f0; font-size: 11px; font-weight: bold; }
        .ae-table td { border: 1px solid #000; padding: 6px 8px; vertical-align: top; }
        .col-codigo { width: 70px; font-family: monospace; font-weight: bold; }
        .col-bncc { width: 110px; font-size: 10px; }
        .col-escopo { font-size: 10px; color: #555; }
        .obs-box { border: 1px solid #000; padding: 12px; min-height: 60px; font-size: 12px; white-space: pre-wrap; page-break-inside: avoid; }
        .signature { margin-top: 40px; text-align: center; font-size: 11px; page-break-inside: avoid; }
        .btn-area { text-align: center; margin: 20px 0; padding: 15px; background: #f0f4ff; border-radius: 8px; }
        .btn-imprimir { background: #4f46e5; color: white; border: none; padding: 12px 30px; font-size: 14px; font-weight: bold; border-radius: 6px; cursor: pointer; margin: 0 5px; }
        .btn-fechar { background: #6b7280; color: white; border: none; padding: 12px 30px; font-size: 14px; font-weight: bold; border-radius: 6px; cursor: pointer; margin: 0 5px; }
        .aviso { color: #4f46e5; font-size: 13px; margin-bottom: 15px; }
        @media print { .btn-area, .aviso { display: none !important; } body { margin: 0; } }
    </style></head><body>
    <div class="btn-area">
        <p class="aviso">📄 <strong>Pré-visualização do PDF</strong> — Clique em "Salvar como PDF" ou "Imprimir"</p>
        <button class="btn-imprimir" onclick="window.print()">🖨️ IMPRIMIR / SALVAR PDF</button>
        <button class="btn-fechar" onclick="window.close()">✕ Fechar</button>
    </div>
    <div class="container">
        <div class="header">
            <h2>SECRETARIA MUNICIPAL DA EDUCAÇÃO DE BATATAIS</h2>
            <h3>EMEB PROFESSORA ESTHER VIANNA BOLOGNA</h3>
            <p>PLANEJAMENTO BIMESTRAL - ${bimestreTexto} ${ano}</p>
        </div>
        <table class="info-table">
            <tr>
                <td style="width: 33%;"><strong>Professor(a):</strong> ${emailProfessor}</td>
                <td style="width: 33%;"><strong>Turma:</strong> ${nomeTurma}</td>
                <td style="width: 34%;"><strong>Bimestre:</strong> ${bimestreTexto}</td>
            </tr>
            <tr><td colspan="3"><strong>Data de emissão:</strong> ${dataHoje}</td></tr>
        </table>
        <h3 class="section-title">🎯 APRENDIZAGENS ESSENCIAIS SELECIONADAS (${aesDetalhes.length} AEs)</h3>`;
    
    Object.keys(agrupadas).sort().forEach(tema => {
        html += `<h4 class="tema-title">📚 ${tema}</h4>`;
        html += `<table class="ae-table"><thead><tr>
            <th class="col-codigo">Código</th><th>Descrição / Título</th>
            <th class="col-bncc">Habilidade BNCC</th><th class="col-escopo">Escopo / Aulas</th>
        </tr></thead><tbody>`;
        
        agrupadas[tema].forEach(ae => {
            html += `<tr>
                <td class="col-codigo">${ae.codigo || ''}</td>
                <td>${ae.titulo || 'Sem descrição'}</td>
                <td class="col-bncc">${ae.habilidade_bncc || '-'}</td>
                <td class="col-escopo">${ae.escopo_resumido || '-'}</td>
            </tr>`;
        });
        
        html += `</tbody></table>`;
    });
    
    if (obs.value) {
        html += `<h3 class="section-title">📝 OBSERVAÇÕES DO PROFESSOR</h3><div class="obs-box">${obs.value}</div>`;
    }
    
    html += `<div class="signature">
        <p>_______________________________________________</p>
        <p><strong>${emailProfessor}</strong></p>
        <p>Professor(a) Responsável</p>
    </div></div></body></html>`;
    
    const novaJanela = window.open('', '_blank', 'width=1200,height=800');
    if (!novaJanela) {
        toast('❌ Pop-up bloqueado! Permita pop-ups para gerar o PDF.', 'error');
        return;
    }
    
    novaJanela.document.open();
    novaJanela.document.write(html);
    novaJanela.document.close();
    
    toast('📄 Pré-visualização aberta! Clique em "IMPRIMIR / SALVAR PDF"', 'success');
}

// ========================================================================
// 📄 FINALIZAR PLANEJAMENTO (salva + gera PDF)
// ========================================================================
async function finalizarPlanejamento() {
    await salvarPlanejamento('finalizado');
    setTimeout(() => { gerarPDFPlanejamento(); }, 1000);
}

// ========================================================================
// ⚡ TELA HOJE — FLUXO DIÁRIO (VERSÃO ÚNICA E LIMPA)
// ========================================================================

async function carregarTelaHoje() {
    console.log('📅 [DIÁRIO] Abrindo Tela Hoje...');
    const professorId = typeof getUsuarioLogadoId === 'function' ? getUsuarioLogadoId() : localStorage.getItem('sb_uid');
    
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

            // Liga o evento de mudança da turma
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

// ========================================================================
// 🎯 BUSCAR AEs E GERAR CHECKBOXES
// ========================================================================
async function carregarAEsDiarioPorTurma() {
    console.log('🔍 [DIÁRIO] Buscando AEs para a turma selecionada...');
    
    const regTurma = document.getElementById('regTurma');
    const container = document.getElementById('regAEContainer');
    const professorId = typeof getUsuarioLogadoId === 'function' ? getUsuarioLogadoId() : localStorage.getItem('sb_uid');
    const turmaId = parseInt(regTurma.value);

    // Limpa campos ao mudar de turma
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

        console.log('🔍 [DIÁRIO] Planejamento:', planejamento);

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
        console.log('🔍 [DIÁRIO] IDs das AEs:', ids);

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

        console.log('✅ [DIÁRIO] AEs carregadas:', aes.length);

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

// ========================================================================
// 📚 AUTOMATIZAÇÃO: PREENCHER CAMPOS AO MARCAR/DESMARCAR CHECKBOXES
// ========================================================================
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

// ========================================================================
// 💾 SALVAR REGISTRO (VERSÃO ÚNICA COM ae_ids)
// ========================================================================
async function salvarRegistroRapido() {
    const professorId = typeof getUsuarioLogadoId === 'function' ? getUsuarioLogadoId() : localStorage.getItem('sb_uid');
    const data = document.getElementById('regData').value;
    const turmaId = parseInt(document.getElementById('regTurma').value);
    const numeroAula = parseInt(document.getElementById('regNumeroAula').value) || 1;
    const aeIdsJson = document.getElementById('regAEsSelecionadas').value;
    const status = document.querySelector('input[name="statusAula"]:checked').value;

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
        document.getElementById('regHabilidades').value = '';
        document.getElementById('regObjetivos').value = '';
        document.getElementById('regConteudo').value = '';
        document.getElementById('regDificuldades').value = '';
        document.getElementById('regEncaminhamentos').value = '';
        document.getElementById('regAEsSelecionadas').value = '[]';
        
        if (typeof carregarResumoSemana === 'function') carregarResumoSemana(professorId);
        if (typeof carregarUltimosRegistros === 'function') carregarUltimosRegistros(professorId);

    } catch (e) {
        console.error('Erro ao salvar:', e);
        toast('Erro ao registrar: ' + e.message, 'error');
    }
}

// ========================================================================
// 🏫 MAPA DE TURMAS (cache para mostrar nomes em vez de IDs)
// ========================================================================
let mapaTurmasCache = null;

async function carregarMapaTurmas() {
    // Se já tem cache, usa ele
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
            console.log(`✅ Mapa de turmas criado: ${Object.keys(mapaTurmasCache).length} turmas`);
        }
    } catch (e) {
        console.error('❌ Erro ao criar mapa de turmas:', e);
    }
    
    return mapaTurmasCache;
}

// ========================================================================
// 🕒 ÚLTIMOS REGISTROS (VERSÃO SIMPLIFICADA - SEM JOIN)
// ========================================================================
async function carregarUltimosRegistros(professorId) {
    const container = document.getElementById('listaUltimosRegistros');
    if (!container) return;
    
    container.innerHTML = '<p style="text-align:center; color:#888;">⏳ Carregando histórico...</p>';

    try {
        console.log('🔍 [HISTÓRICO] Buscando registros para professor:', professorId);
        await carregarMapaTurmas(); // ← ADICIONE ESTA LINHA AQUI
        const { data, error } = await supabase
            .from('registro_aula')
            .select('*')
            .eq('professor_id', professorId)
            .order('data_aula', { ascending: false })
            .limit(5);

        if (error) {
            console.error('❌ [HISTÓRICO] Erro na consulta:', error);
            container.innerHTML = '<p style="text-align:center; color:#dc3545;">Erro: ' + error.message + '</p>';
            return;
        }

        console.log('📊 [HISTÓRICO] Registros encontrados:', data?.length || 0);

        if (!data || data.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#888; padding: 20px;">Nenhum registro ainda.<br>Seja o primeiro a registrar uma aula!</p>';
            return;
        }

        // Para cada registro, busca os detalhes das AEs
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

// ========================================================================
// 🎨 RENDERIZAR LISTA DE REGISTROS
// ========================================================================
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

// ========================================================================
// 📊 RESUMO DA SEMANA
// ========================================================================
async function carregarResumoSemana(professorId) {
    const seteDiasAtras = new Date();
    seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);
    
    try {
        const { count, error } = await supabase
            .from('registro_aula')
            .select('*', { count: 'exact', head: true })
            .eq('professor_id', professorId)
            .gte('data_aula', seteDiasAtras.toISOString().split('T')[0]);
            
        if (!error) {
            const stat = document.getElementById('statAulasSemana');
            if (stat) stat.textContent = count || 0;
        }
        
        const { count: countPend } = await supabase
            .from('registro_aula')
            .select('*', { count: 'exact', head: true })
            .eq('professor_id', professorId)
            .eq('status', 'remarcado');
            
        if (!error) {
            const statPend = document.getElementById('statPendencias');
            if (statPend) statPend.textContent = countPend || 0;
        }
    } catch (e) {
        console.error('Erro no resumo:', e);
    }
}

// ========================================================================
// 📅 PLANEJAMENTO ANUAL - CARREGAR TURMAS (COM ANO EMBUTIDO)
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
                // Extrai o ano do nome (ex: "6º Ano A" → 6)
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
// 🎯 CARREGAR TODAS AS AEs DO ANO (AUTOMÁTICO + AGRUPADO POR BIMESTRE)
// ========================================================================
async function carregarAEsAnual() {
    console.log('🔍 [ANUAL] Carregando AEs automaticamente...');
    
    const selectTurma = document.getElementById('selTurmaAnual');
    const container = document.getElementById('containerAEsAnual');
    const professorId = typeof getUsuarioLogadoId === 'function' ? getUsuarioLogadoId() : localStorage.getItem('sb_uid');
    
    if (!container) return;
    
    const turmaId = parseInt(selectTurma.value);
    const optionSelecionado = selectTurma.options[selectTurma.selectedIndex];
    const anoEscolar = parseInt(optionSelecionado?.dataset?.ano || 0);
    
    console.log('🔍 [ANUAL] Turma:', turmaId, '| Ano Escolar:', anoEscolar);
    
    if (!turmaId || !anoEscolar) {
        container.innerHTML = '<p style="color: #888; text-align: center; font-size: 13px;">Selecione uma turma com ano no nome (ex: "6º Ano A").</p>';
        return;
    }
    
    container.innerHTML = '<p style="color: #4f46e5; text-align: center; font-size: 13px;">⏳ Carregando todas as AEs do ' + anoEscolar + 'º ano...</p>';
    
    try {
        // Busca TODAS as AEs do ano escolar, sem filtro de bimestre
        const { data: aes, error } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, bimestre, habilidade_bncc')
            .eq('ano', anoEscolar)
            .order('bimestre', { ascending: true })
            .then(() => supabase
                .from('aprendizagens_essenciais')
                .select('id, codigo, titulo, bimestre, habilidade_bncc')
                .eq('ano', anoEscolar)
                .order('codigo', { ascending: true })
            );
        
        // Versão simplificada (sem then duplo):
        const { data: aes2, error: error2 } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, bimestre, habilidade_bncc')
            .eq('ano', anoEscolar)
            .order('bimestre', { ascending: true });
        
        console.log('🔍 [ANUAL] Resultado:', { total: aes2?.length || 0, error: error2 });
        
        if (error2) {
            container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro: ' + error2.message + '</p>';
            return;
        }
        
        if (!aes2 || aes2.length === 0) {
            container.innerHTML = `<p style="color: #888; text-align: center;">Nenhuma AE encontrada para o ${anoEscolar}º ano.</p>`;
            return;
        }
        
        // Agrupa por bimestre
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
        console.log(`✅ [ANUAL] ${total} AEs carregadas e organizadas por bimestre!`);
        
        // Se houver planejamento existente, marca as AEs salvas
        if (professorId && turmaId) {
            await marcarAEsSalvasAnual(professorId, turmaId);
        }
        
    } catch (e) {
        console.error('❌ [ANUAL] Erro crítico:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro: ' + e.message + '</p>';
    }
}

// ========================================================================
// 🔍 MARCAR AEs JÁ SALVAS NO PLANEJAMENTO
// ========================================================================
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
    document.getElementById('regAEsSelecionadasAnual').value = JSON.stringify(ids);
    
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

// ========================================================================
// 🔍 BUSCAR PLANEJAMENTO ANUAL (AJUSTADO)
// ========================================================================
async function buscarPlanejamentoAnual() {
    console.log('🔍 [ANUAL] Buscando planejamento existente...');
    
    const selectTurma = document.getElementById('selTurmaAnual');
    const turmaId = parseInt(selectTurma.value);
    const anoLetivo = parseInt(document.getElementById('selAnoAnual').value);
    const professorId = typeof getUsuarioLogadoId === 'function' ? getUsuarioLogadoId() : localStorage.getItem('sb_uid');

    if (!turmaId || !anoLetivo || !professorId) return;

    // Carrega as AEs automaticamente
    await carregarAEsAnual();

    // Preenche os outros campos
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
            document.getElementById('inpDisciplinaAnual').value = data.disciplina || 'Matemática';
            document.getElementById('txtObjetivosAnual').value = data.objetivos_gerais || '';
            document.getElementById('txtMetodologiaAnual').value = data.metodologia_anual || '';
            document.getElementById('txtRecursosAnual').value = data.recursos_permanentes || '';
            document.getElementById('txtProjetosAnual').value = data.projetos || '';
            document.getElementById('txtAvaliacaoAnual').value = data.avaliacao_anual || '';
            document.getElementById('inpMetaAprovacao').value = data.meta_aprovacao || 70;
            document.getElementById('inpMetaParticipacao').value = data.meta_participacao || 80;
            toast('📂 Planejamento anual carregado!', 'info');
        }
    } catch (e) { console.error('❌ [ANUAL] Erro:', e); }
}

// ========================================================================
// 💾 SALVAR PLANEJAMENTO ANUAL (COM SESSÃO FORÇADA)
// ========================================================================
async function salvarPlanejamentoAnual(status) {
    console.log('💾 [ANUAL] Salvando planejamento...', status);
    
    const turmaId = parseInt(document.getElementById('selTurmaAnual').value);
    const ano = parseInt(document.getElementById('selAnoAnual').value);

    if (!turmaId || !ano) {
        toast('Selecione a turma e o ano!', 'error');
        return;
    }

    // 🔒 FORÇA A SESSÃO ATIVA ANTES DE SALVAR
    console.log('🔒 [ANUAL] Verificando sessão...');
    const { data: { user }, error: sessionError } = await supabase.auth.getUser();
    
    if (sessionError || !user) {
        console.error('❌ [ANUAL] Sessão inválida:', sessionError);
        toast('Sessão expirada! Faça login novamente.', 'error');
        return;
    }
    
    const professorId = user.id;
    console.log('✅ [ANUAL] Sessão válida. Professor ID:', professorId);

    const aeIdsJson = document.getElementById('regAEsSelecionadasAnual').value;
    let aeIdsArray = [];
    try {
        aeIdsArray = JSON.parse(aeIdsJson);
    } catch (e) {
        console.error('Erro ao parsear ae_ids:', e);
    }

    const dados = {
        professor_id: professorId,
        turma_id: turmaId,
        ano_letivo: ano,
        disciplina: document.getElementById('inpDisciplinaAnual').value,
        objetivos_gerais: document.getElementById('txtObjetivosAnual').value,
        metodologia_anual: document.getElementById('txtMetodologiaAnual').value,
        recursos_permanentes: document.getElementById('txtRecursosAnual').value,
        projetos: document.getElementById('txtProjetosAnual').value,
        avaliacao_anual: document.getElementById('txtAvaliacaoAnual').value,
        meta_aprovacao: parseFloat(document.getElementById('inpMetaAprovacao').value) || 70,
        meta_participacao: parseFloat(document.getElementById('inpMetaParticipacao').value) || 80,
        ae_ids: aeIdsArray,
        status: status,
        updated_at: new Date().toISOString()
    };

    console.log('💾 [ANUAL] Dados a salvar:', dados);

    try {
        // Verifica se já existe
        const { data: existente, error: errorBusca } = await supabase
            .from('planejamento_anual')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', ano)
            .maybeSingle();

        if (errorBusca) {
            console.error('❌ [ANUAL] Erro na busca:', errorBusca);
            throw errorBusca;
        }

        let response;
        if (existente) {
            console.log('✏️ [ANUAL] Atualizando ID:', existente.id);
            response = await supabase
                .from('planejamento_anual')
                .update(dados)
                .eq('id', existente.id)
                .select();
        } else {
            console.log('➕ [ANUAL] Criando novo registro');
            response = await supabase
                .from('planejamento_anual')
                .insert([dados])
                .select();
        }

        if (response.error) {
            console.error('❌ [ANUAL] Erro no salvamento:', response.error);
            throw response.error;
        }

        console.log('✅ [ANUAL] Salvamento bem-sucedido:', response.data);
        toast(`✅ Planejamento Anual ${status === 'finalizado' ? 'finalizado' : 'salvo como rascunho'}!`, 'success');
        
    } catch (e) {
        console.error('❌ [ANUAL] Erro ao salvar:', e);
        toast('Erro ao salvar: ' + e.message, 'error');
    }
}

// ========================================================================
// 📝 PLANEJAMENTO DE AULA - CARREGAR TELA
// ========================================================================
async function carregarTelaPlanejamentoAula() {
    console.log('📝 [AULA] Tela aberta, carregando turmas...');
    const select = document.getElementById('selTurmaAula');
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
        }
    } catch (e) { console.error('❌ [AULA] Erro turmas:', e); }
    
    // Gera os 5 cartões vazios
    gerarCartoesAulas();
}

// ========================================================================
// 🎴 GERAR 5 CARTÕES DE AULAS
// ========================================================================
function gerarCartoesAulas() {
    const container = document.getElementById('containerCartoesAulas');
    if (!container) return;
    
    let html = '';
    for (let i = 1; i <= 5; i++) {
        html += `
        <div class="card" style="border-left: 4px solid #4f46e5;">
            <h4 style="margin: 0 0 12px 0; color: #4f46e5;">📚 Aula ${i}</h4>
            
            <div class="form-group">
                <label>🎯 Habilidade (digite o código)</label>
                <input type="text" id="ae_busca_${i}" placeholder="Ex: EF06MA11" 
                       oninput="buscarAE(${i}, this.value)" 
                       style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                <div id="ae_sugestoes_${i}" style="max-height: 150px; overflow-y: auto; border: 1px solid #ddd; border-radius: 4px; margin-top: 4px; display: none; background: white;"></div>
                <input type="hidden" id="ae_id_${i}" value="">
            </div>
            
            <div class="form-group">
                <label>📝 Descritivo (auto)</label>
                <textarea id="descritivo_${i}" rows="2" readonly style="width: 100%; padding: 8px; background: #f3f4f6; border: 1px solid #ddd; border-radius: 4px; font-size: 12px;"></textarea>
            </div>
            
            <div class="form-group">
                <label>📚 Objeto do Conhecimento (auto)</label>
                <textarea id="objeto_${i}" rows="2" readonly style="width: 100%; padding: 8px; background: #f3f4f6; border: 1px solid #ddd; border-radius: 4px; font-size: 12px;"></textarea>
            </div>
            
            <div class="form-group">
                <label>🛠️ Estratégias e Recursos</label>
                <textarea id="estrategias_${i}" rows="2" placeholder="Ex: Aula expositiva, slides, livro didático..." 
                          style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;"></textarea>
            </div>
            
            <div class="form-group">
                <label>✅ Atividade Avaliativa</label>
                <textarea id="avaliacao_${i}" rows="2" placeholder="Ex: Exercícios do livro p.45..." 
                          style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;"></textarea>
            </div>
            
            <div class="form-group">
                <label>📋 Tipo e Conteúdo da Atividade</label>
                <input type="text" id="tipo_avaliacao_${i}" placeholder="Ex: Individual, 5 questões de frações" 
                       style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div class="form-group">
                <label>🧩 Atividade Adaptada (NEE)</label>
                <textarea id="adaptacao_${i}" rows="2" placeholder="Ex: Reduzir nº de questões, usar apoio visual..." 
                          style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;"></textarea>
            </div>
        </div>`;
    }
    
    container.innerHTML = html;
}

// ========================================================================
// 🔍 AUTOCOMPLETE DE AE (BUSCA NA TABELA aprendizagens_essenciais)
// ========================================================================
let debounceTimer = null;

async function buscarAE(numeroAula, texto) {
    clearTimeout(debounceTimer);
    const sugestoesDiv = document.getElementById(`ae_sugestoes_${numeroAula}`);
    
    if (!texto || texto.length < 3) {
        sugestoesDiv.style.display = 'none';
        return;
    }
    
    debounceTimer = setTimeout(async () => {
        try {
            const { data: aes, error } = await supabase
                .from('aprendizagens_essenciais')
                .select('id, codigo, titulo, escopo_resumido, unidade_tematica')
                .ilike('codigo', `%${texto}%`)
                .limit(5);
            
            if (error) throw error;
            
            if (!aes || aes.length === 0) {
                sugestoesDiv.innerHTML = '<p style="padding: 8px; color: #888; font-size: 12px;">Nenhuma AE encontrada</p>';
                sugestoesDiv.style.display = 'block';
                return;
            }
            
            sugestoesDiv.innerHTML = aes.map(ae => `
                <div onclick="selecionarAE(${numeroAula}, ${ae.id}, '${ae.codigo.replace(/'/g, "\\'")}', '${ae.titulo.replace(/'/g, "\\'")}', '${(ae.escopo_resumido || '').replace(/'/g, "\\'")}')" 
                     style="padding: 8px; cursor: pointer; border-bottom: 1px solid #eee; font-size: 12px;">
                    <strong style="color: #4f46e5;">${ae.codigo}</strong> - ${ae.titulo}
                    <div style="color: #666; font-size: 11px;">${ae.unidade_tematica || ''}</div>
                </div>
            `).join('');
            
            sugestoesDiv.style.display = 'block';
            
        } catch (e) {
            console.error('Erro ao buscar AE:', e);
        }
    }, 300);
}

function selecionarAE(numeroAula, aeId, codigo, titulo, objeto) {
    document.getElementById(`ae_busca_${numeroAula}`).value = codigo;
    document.getElementById(`ae_id_${numeroAula}`).value = aeId;
    document.getElementById(`descritivo_${numeroAula}`).value = titulo;
    document.getElementById(`objeto_${numeroAula}`).value = objeto;
    document.getElementById(`ae_sugestoes_${numeroAula}`).style.display = 'none';
}

// Fecha sugestões ao clicar fora
document.addEventListener('click', function(e) {
    if (!e.target.id || !e.target.id.startsWith('ae_busca_')) {
        document.querySelectorAll('[id^="ae_sugestoes_"]').forEach(div => {
            div.style.display = 'none';
        });
    }
});

// ========================================================================
// 💾 SALVAR PLANEJAMENTO DE AULA
// ========================================================================
async function salvarPlanejamentoAula(status) {
    console.log('💾 [AULA] Salvando...', status);
    
    const turmaId = parseInt(document.getElementById('selTurmaAula').value);
    const ano = parseInt(document.getElementById('selAnoAula').value);
    const bimestre = parseInt(document.getElementById('selBimestreAula').value);
    const mes = document.getElementById('mesAula').value;
    const numSemana = parseInt(document.getElementById('numSemanaAula').value);
    const professorId = getUsuarioLogadoId();
    
    if (!turmaId || !ano || !bimestre || !numSemana) {
        toast('Preencha turma, ano, bimestre e nº da semana!', 'error');
        return;
    }
    
    if (!professorId) {
        toast('Erro: usuário não identificado!', 'error');
        return;
    }
    
    // Coleta dados das 5 aulas
    const aulas = [];
    for (let i = 1; i <= 5; i++) {
        const aeId = document.getElementById(`ae_id_${i}`).value;
        const habilidades = document.getElementById(`ae_busca_${i}`).value;
        const objetivos = document.getElementById(`descritivo_${i}`).value;
        const conteudo = document.getElementById(`objeto_${i}`).value;
        const estrategias = document.getElementById(`estrategias_${i}`).value;
        const avaliacao = document.getElementById(`avaliacao_${i}`).value;
        const tipo = document.getElementById(`tipo_avaliacao_${i}`).value;
        const adaptacao = document.getElementById(`adaptacao_${i}`).value;
        
        // Só salva se tiver pelo menos a habilidade preenchida
        if (habilidades || aeId) {
            aulas.push({
                professor_id: professorId,
                turma_id: turmaId,
                ano_letivo: ano,
                bimestre: bimestre,
                numero_semana: numSemana,
                numero_aula: i,
                ae_id: aeId ? parseInt(aeId) : null,
                habilidades: habilidades,
                objetivos: objetivos,
                conteudo: conteudo,
                estrategias_recursos: estrategias,
                atividade_avaliativa: avaliacao,
                tipo: tipo,
                alunos_nee_adaptacao: adaptacao ? JSON.stringify({adaptacao: adaptacao}) : null,
                status: status
            });
        }
    }
    
    if (aulas.length === 0) {
        toast('Preencha pelo menos uma aula!', 'error');
        return;
    }
    
    try {
        // Deleta as aulas existentes desta semana (para recriar)
        await supabase
            .from('plano_aula')
            .delete()
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', ano)
            .eq('bimestre', bimestre)
            .eq('numero_semana', numSemana);
        
        // Insere as novas
        const { error } = await supabase
            .from('plano_aula')
            .insert(aulas);
        
        if (error) throw error;
        
        toast(`✅ ${aulas.length} aula(s) ${status === 'confirmado' ? 'confirmada(s)' : 'salva(s)'}!`, 'success');
        
    } catch (e) {
        console.error('❌ [AULA] Erro:', e);
        toast('Erro ao salvar: ' + e.message, 'error');
    }
}

// ========================================================================
// 👁️ GERAR PREVIEW DA TABELA
// ========================================================================
function gerarPreviewTabela() {
    const area = document.getElementById('areaPreviewTabela');
    const conteudo = document.getElementById('previewTabelaConteudo');
    
    let html = `
    <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
        <thead>
            <tr style="background: #4f46e5; color: white;">
                <th style="padding: 6px; border: 1px solid #ddd; min-width: 120px;">Campo</th>
                <th style="padding: 6px; border: 1px solid #ddd;">Aula 1</th>
                <th style="padding: 6px; border: 1px solid #ddd;">Aula 2</th>
                <th style="padding: 6px; border: 1px solid #ddd;">Aula 3</th>
                <th style="padding: 6px; border: 1px solid #ddd;">Aula 4</th>
                <th style="padding: 6px; border: 1px solid #ddd;">Aula 5</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; background: #f0f4ff;">🎯 Habilidade</td>`;
    
    for (let i = 1; i <= 5; i++) {
        html += `<td style="padding: 6px; border: 1px solid #ddd;">${document.getElementById(`ae_busca_${i}`).value || '-'}</td>`;
    }
    html += `</tr><tr>
                <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; background: #f0f4ff;">📝 Descritivo</td>`;
    for (let i = 1; i <= 5; i++) {
        html += `<td style="padding: 6px; border: 1px solid #ddd;">${document.getElementById(`descritivo_${i}`).value || '-'}</td>`;
    }
    html += `</tr><tr>
                <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; background: #f0f4ff;">📚 Objeto</td>`;
    for (let i = 1; i <= 5; i++) {
        html += `<td style="padding: 6px; border: 1px solid #ddd;">${document.getElementById(`objeto_${i}`).value || '-'}</td>`;
    }
    html += `</tr><tr>
                <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; background: #f0f4ff;">🛠️ Estratégias</td>`;
    for (let i = 1; i <= 5; i++) {
        html += `<td style="padding: 6px; border: 1px solid #ddd;">${document.getElementById(`estrategias_${i}`).value || '-'}</td>`;
    }
    html += `</tr><tr>
                <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; background: #f0f4ff;">✅ Atividade Aval.</td>`;
    for (let i = 1; i <= 5; i++) {
        html += `<td style="padding: 6px; border: 1px solid #ddd;">${document.getElementById(`avaliacao_${i}`).value || '-'}</td>`;
    }
    html += `</tr><tr>
                <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; background: #f0f4ff;">📋 Tipo</td>`;
    for (let i = 1; i <= 5; i++) {
        html += `<td style="padding: 6px; border: 1px solid #ddd;">${document.getElementById(`tipo_avaliacao_${i}`).value || '-'}</td>`;
    }
    html += `</tr><tr>
                <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; background: #f0f4ff;">🧩 Adaptação NEE</td>`;
    for (let i = 1; i <= 5; i++) {
        html += `<td style="padding: 6px; border: 1px solid #ddd;">${document.getElementById(`adaptacao_${i}`).value || '-'}</td>`;
    }
    html += `</tr></tbody></table>`;
    
    conteudo.innerHTML = html;
    area.style.display = 'block';
    area.scrollIntoView({ behavior: 'smooth' });
}

// ========================================================================
// 📋 COPIAR TABULADO (PARA COLAR NO GOOGLE SHEETS)
// ========================================================================
function copiarTabulado() {
    const linhas = [
        ['Campo', 'Aula 1', 'Aula 2', 'Aula 3', 'Aula 4', 'Aula 5'],
        ['Habilidade'],
        ['Descritivo'],
        ['Objeto do Conhecimento'],
        ['Estratégias e Recursos'],
        ['Atividade Avaliativa'],
        ['Tipo e Conteúdo'],
        ['Atividade Adaptada (NEE)']
    ];
    
    for (let i = 1; i <= 5; i++) {
        linhas[1].push(document.getElementById(`ae_busca_${i}`).value || '');
        linhas[2].push(document.getElementById(`descritivo_${i}`).value || '');
        linhas[3].push(document.getElementById(`objeto_${i}`).value || '');
        linhas[4].push(document.getElementById(`estrategias_${i}`).value || '');
        linhas[5].push(document.getElementById(`avaliacao_${i}`).value || '');
        linhas[6].push(document.getElementById(`tipo_avaliacao_${i}`).value || '');
        linhas[7].push(document.getElementById(`adaptacao_${i}`).value || '');
    }
    
    // Converte para texto tabulado (TAB entre colunas, ENTER entre linhas)
    const textoTabulado = linhas.map(linha => linha.join('\t')).join('\n');
    
    // Copia para a área de transferência
    navigator.clipboard.writeText(textoTabulado).then(() => {
        toast('✅ Tabela copiada! Cole no Google Sheets com Ctrl+V', 'success');
    }).catch(() => {
        // Fallback para navegadores mais antigos
        const textarea = document.createElement('textarea');
        textarea.value = textoTabulado;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        toast('✅ Tabela copiada! Cole no Google Sheets com Ctrl+V', 'success');
    });
}

// ========================================================================
// 🔄 CARREGAR CONTEXTO DA AULA (quando muda turma/ano/bimestre)
// ========================================================================
async function carregarContextoAula() {
    const turmaId = parseInt(document.getElementById('selTurmaAula').value);
    const ano = parseInt(document.getElementById('selAnoAula').value);
    const bimestre = parseInt(document.getElementById('selBimestreAula').value);
    const numSemana = parseInt(document.getElementById('numSemanaAula').value);
    const professorId = getUsuarioLogadoId();
    
    if (!turmaId || !ano || !bimestre || !numSemana || !professorId) return;
    
    try {
        const { data: aulasExistentes, error } = await supabase
            .from('plano_aula')
            .select('*')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', ano)
            .eq('bimestre', bimestre)
            .eq('numero_semana', numSemana)
            .order('numero_aula', { ascending: true });
        
        if (error) throw error;
        
        if (aulasExistentes && aulasExistentes.length > 0) {
            // Preenche os cartões com os dados existentes
            aulasExistentes.forEach(aula => {
                const i = aula.numero_aula;
                if (i >= 1 && i <= 5) {
                    document.getElementById(`ae_busca_${i}`).value = aula.habilidades || '';
                    document.getElementById(`ae_id_${i}`).value = aula.ae_id || '';
                    document.getElementById(`descritivo_${i}`).value = aula.objetivos || '';
                    document.getElementById(`objeto_${i}`).value = aula.conteudo || '';
                    document.getElementById(`estrategias_${i}`).value = aula.estrategias_recursos || '';
                    document.getElementById(`avaliacao_${i}`).value = aula.atividade_avaliativa || '';
                    document.getElementById(`tipo_avaliacao_${i}`).value = aula.tipo || '';
                    
                    // Adaptação pode estar em JSON
                    if (aula.alunos_nee_adaptacao) {
                        try {
                            const adapt = JSON.parse(aula.alunos_nee_adaptacao);
                            document.getElementById(`adaptacao_${i}`).value = adapt.adaptacao || '';
                        } catch (e) {
                            document.getElementById(`adaptacao_${i}`).value = aula.alunos_nee_adaptacao;
                        }
                    }
                }
            });
            
            toast('📂 Planejamento da semana carregado!', 'info');
        }
        
    } catch (e) {
        console.error('❌ [AULA] Erro ao carregar:', e);
    }
}

// ========================================================================
// 🧙‍♂️ WIZARD DE PLANEJAMENTO DE AULA - v2
// ========================================================================
let passoAtual = 1;
const totalPassos = 5;
let aesDisponiveis = [];
let perfisNEETurma = [];

function mudarPasso(direcao) {
    if (direcao === 1 && !validarPassoAtual()) return;

    document.getElementById(`step${passoAtual}`).style.display = 'none';
    passoAtual += direcao;
    document.getElementById(`step${passoAtual}`).style.display = 'block';
    
    atualizarInterfaceWizard();
    
    if (passoAtual === 5) gerarResumoFinal();
}

function atualizarInterfaceWizard() {
    const porcentagem = (passoAtual / totalPassos) * 100;
    document.getElementById('barraProgresso').style.width = `${porcentagem}%`;
    document.getElementById('progressoTexto').innerText = `${Math.round(porcentagem)}%`;
    
    const titulos = ['Contexto', 'Habilidades (AEs)', 'Estratégias e Material', 'Avaliação e NEE', 'Revisar e Exportar'];
    document.getElementById('passoAtualTexto').innerText = `Passo ${passoAtual} de 5: ${titulos[passoAtual-1]}`;

    document.getElementById('btnVoltar').style.display = passoAtual === 1 ? 'none' : 'block';
    document.getElementById('btnAvancar').style.display = passoAtual === 5 ? 'none' : 'block';
    document.getElementById('btnSalvar').style.display = passoAtual === 5 ? 'block' : 'none';
    document.getElementById('btnCopiar').style.display = passoAtual === 5 ? 'block' : 'none';
    document.getElementById('btnNovo').style.display = passoAtual === 5 ? 'block' : 'none';
}

function novoPlanejamento() {
    if (!confirm('Iniciar um novo planejamento? Os dados não salvos serão perdidos.')) return;
    
    // Limpa todos os campos
    document.querySelectorAll('#view-planejamento-aula input, #view-planejamento-aula textarea, #view-planejamento-aula select').forEach(el => {
        if (el.type === 'checkbox') el.checked = false;
        else if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else el.value = '';
    });
    
    document.getElementById('w_descritivo').value = '';
    document.getElementById('w_objeto').value = '';
    document.getElementById('listaAEsWizard').innerHTML = '<p style="color: #888; text-align: center;">Selecione a turma e o bimestre...</p>';
    document.getElementById('resultadoIAEstrategias').innerHTML = '';
    document.getElementById('resultadoIAAdaptacao').innerHTML = '';
    document.getElementById('avisoNEE').style.display = 'none';
    document.getElementById('detalhesNEE').style.display = 'none';
    
    passoAtual = 1;
    document.querySelectorAll('.wizard-step').forEach(s => s.style.display = 'none');
    document.getElementById('step1').style.display = 'block';
    atualizarInterfaceWizard();
}

function validarPassoAtual() {
    if (passoAtual === 1) {
        if (!document.getElementById('w_turma').value || !document.getElementById('w_data').value) {
            toast('Preencha a Turma e a Data.', 'error');
            return false;
        }
    }
    if (passoAtual === 2) {
        const ids = JSON.parse(document.getElementById('w_ae_ids').value || '[]');
        if (ids.length === 0) {
            toast('Selecione pelo menos uma AE.', 'error');
            return false;
        }
    }
    return true;
}

// Carrega turmas e inicia o wizard
async function carregarTelaPlanejamentoAula() {
    passoAtual = 1;
    document.querySelectorAll('.wizard-step').forEach(s => s.style.display = 'none');
    document.getElementById('step1').style.display = 'block';
    atualizarInterfaceWizard();
    
    const selectTurma = document.getElementById('w_turma');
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

// Quando muda turma ou bimestre, carrega as AEs
async function carregarContextoWizard() {
    await carregarAEsDoBimestre();
    const turmaId = document.getElementById('w_turma').value;
    if (turmaId) await verificarNEETurma(turmaId);
}

// ========================================================================
// 🎯 CORREÇÃO: CARREGAR AEs (EXTRAI ANO ESCOLAR DO NOME DA TURMA)
// ========================================================================
async function carregarAEsDoBimestre() {
    const turmaId = document.getElementById('w_turma').value;
    const bimestre = parseInt(document.getElementById('w_bimestre').value);
    const container = document.getElementById('listaAEsWizard');
    
    if (!turmaId) {
        container.innerHTML = '<p style="color: #888; text-align: center;">Selecione a turma...</p>';
        return;
    }
    
    container.innerHTML = '<p style="color: #4f46e5; text-align: center;">⏳ Carregando AEs...</p>';
    
    try {
        // 1. Pega o nome da turma para extrair o ano escolar
        const { data: turma } = await supabase.from('turmas').select('nome').eq('id', turmaId).single();
        let anoEscolar = 6; // Fallback
        if (turma && turma.nome) {
            const match = turma.nome.match(/(\d+)[º°a]?\s*(ano|série|serie)/i);
            if (match) anoEscolar = parseInt(match[1]);
        }

        // 2. Busca as AEs corretas (ano escolar, não ano letivo)
        const { data: aes, error } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, escopo_resumido, unidade_tematica')
            .eq('ano', anoEscolar)
            .eq('bimestre', bimestre)
            .order('codigo');
            
        if (error) throw error;
        
        aesDisponiveis = aes || [];
        
        if (aesDisponiveis.length === 0) {
            container.innerHTML = `<p style="color: #888; text-align: center;">Nenhuma AE encontrada para ${anoEscolar}º ano, ${bimestre}º bimestre.</p>`;
            return;
        }
        
        // 3. Monta o HTML limpo (agrupado por unidade temática)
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
        
        container.innerHTML = html;
        console.log(`✅ ${aesDisponiveis.length} AEs carregadas para o ${anoEscolar}º ano`);
        
    } catch (e) {
        console.error('Erro AEs:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro ao carregar.</p>';
    }
}

// ========================================================================
// 🤖 CONFIGURAÇÃO DA IA (WIZARD)
// ========================================================================
async function chamarIAWizard(prompt) {
    // ⚠️ JONAS: COLE AQUI A CHAMADA DA SUA IA (GROQ/GEMINI)
    // Exemplo de como deve ser (ajuste conforme seu backend):
    
    /*
    try {
        const response = await fetch('https://omr-backend-laboratorio.onrender.com/api/ia/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mensagem: prompt })
        });
        const data = await response.json();
        return data.resposta || data.message;
    } catch (e) {
        return "Erro ao conectar com a IA: " + e.message;
    }
    */
   
    // Enquanto não configurar, retorna um aviso:
    return "⚠️ IA ainda não configurada. Por favor, conecte a função chamarIAWizard ao seu backend de IA.";
}

// Função que usa a IA no Passo 3
async function sugerirIAEstrategias() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids').value || '[]');
    const resultadoDiv = document.getElementById('resultadoIAEstrategias');
    
    if (aeIds.length === 0) {
        toast('Selecione pelo menos uma AE no Passo 2.', 'error');
        return;
    }
    
    const aesTexto = aesDisponiveis.filter(ae => aeIds.includes(ae.id)).map(ae => `${ae.codigo} - ${ae.titulo}`).join('; ');
    const material = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value).join(', ');
    
    resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA pensando...</p>';
    
    const prompt = `Você é um especialista em didática. Sugira 3 estratégias de ensino para:
    Habilidades: ${aesTexto}
    Material: ${material || 'Não especificado'}
    Responda em lista curta.`;

    const resposta = await chamarIAWizard(prompt);
    resultadoDiv.innerHTML = `<div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border-left: 4px solid #10b981; font-size: 13px; white-space: pre-wrap;">${resposta}</div>
    <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('estrategias')">✅ Usar esta sugestão</button>`;
}

function atualizarAEsWizard() {
    const checks = document.querySelectorAll('.ae-wizard-check:checked');
    const ids = Array.from(checks).map(c => parseInt(c.value));
    document.getElementById('w_ae_ids').value = JSON.stringify(ids);
    
    // Concatena descritivos e objetos
    const descritivos = Array.from(checks).map(c => `• ${c.dataset.codigo}: ${c.dataset.titulo}`).join('\n');
    const objetos = Array.from(checks).map(c => `• ${c.dataset.codigo}: ${c.dataset.objeto || 'Não informado'}`).join('\n');
    
    document.getElementById('w_descritivo').value = descritivos;
    document.getElementById('w_objeto').value = objetos;
    
    document.getElementById('contadorAEsWizard').textContent = `${ids.length} selecionada${ids.length !== 1 ? 's' : ''}`;
}

function marcarTodasAEsWizard() {
    document.querySelectorAll('.ae-wizard-check').forEach(c => c.checked = true);
    atualizarAEsWizard();
}

function desmarcarTodasAEsWizard() {
    document.querySelectorAll('.ae-wizard-check').forEach(c => c.checked = false);
    atualizarAEsWizard();
}

// Verifica NEE na turma
async function verificarNEETurma(turmaId) {
    try {
        const { data: perfis, error } = await supabase
            .from('perfis_nee')
            .select('id, aluno_nome, tipo_nee, nivel_suporte, estrategias_preferenciais')
            .eq('turma_id', turmaId);
        
        if (error) throw error;
        
        perfisNEETurma = perfis || [];
        
        if (perfisNEETurma.length > 0) {
            document.getElementById('avisoNEE').style.display = 'block';
            document.getElementById('textoNEE').textContent = `Esta turma possui ${perfisNEETurma.length} aluno(s) com NEE cadastrado(s).`;
            
            const detalhes = perfisNEETurma.map(p => 
                `• ${p.aluno_nome || 'Aluno'}: ${p.tipo_nee} (Nível ${p.nivel_suporte})`
            ).join('<br>');
            
            document.getElementById('detalhesNEE').innerHTML = `<strong>Perfis detectados:</strong><br>${detalhes}`;
            document.getElementById('detalhesNEE').style.display = 'block';
        } else {
            document.getElementById('avisoNEE').style.display = 'none';
            document.getElementById('detalhesNEE').style.display = 'none';
        }
    } catch (e) {
        console.error('Erro NEE:', e);
    }
}

// IA: Sugerir Estratégias (usando Groq via backend ou direto)
async function sugerirIAEstrategias() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids').value || '[]');
    const estrategias = document.getElementById('w_estrategias').value;
    const material = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value).join(', ');
    
    if (aeIds.length === 0) {
        toast('Selecione pelo menos uma AE no Passo 2.', 'error');
        return;
    }
    
    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo} - ${ae.titulo}`)
        .join('; ');
    
    const resultadoDiv = document.getElementById('resultadoIAEstrategias');
    resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA pensando...</p>';
    
    const prompt = `Você é um especialista em didática de Matemática para Ensino Fundamental.
Sugira 3 estratégias de ensino para esta aula:

Habilidades: ${aesTexto}
Material disponível: ${material || 'Não especificado'}
Estratégias já pensadas: ${estrategias || 'Nenhuma'}

Responda em formato de lista, cada estratégia com 2-3 linhas, em português.`;

    try {
        // Tenta usar a função de IA do sistema (se existir)
        if (typeof chamarIA === 'function') {
            const resposta = await chamarIA(prompt);
            resultadoDiv.innerHTML = `<div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border-left: 4px solid #10b981; font-size: 13px; white-space: pre-wrap;">${resposta}</div>
            <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('estrategias')">✅ Usar esta sugestão</button>`;
        } else {
            // Fallback: usa fetch direto para o backend de IA
            const response = await fetch('https://omr-backend-laboratorio.onrender.com/api/ia/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mensagem: prompt })
            });
            const data = await response.json();
            const texto = data.resposta || data.message || JSON.stringify(data);
            resultadoDiv.innerHTML = `<div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border-left: 4px solid #10b981; font-size: 13px; white-space: pre-wrap;">${texto}</div>
            <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('estrategias')">✅ Usar esta sugestão</button>`;
        }
    } catch (e) {
        resultadoDiv.innerHTML = `<p style="color: #dc3545;">Erro: ${e.message}</p>`;
    }
}

function usarSugestaoIA(campo) {
    const resultadoDiv = document.getElementById(`resultadoIA${campo === 'estrategias' ? 'Estrategias' : 'Adaptacao'}`);
    const textoDiv = resultadoDiv.querySelector('div');
    if (textoDiv) {
        if (campo === 'estrategias') {
            document.getElementById('w_estrategias').value = textoDiv.textContent;
        } else {
            document.getElementById('w_adaptacao').value = textoDiv.textContent;
        }
        toast('✅ Sugestão aplicada!', 'success');
    }
}

// IA: Sugerir Adaptação NEE
async function sugerirAdaptacaoIA() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids').value || '[]');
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
    
    resultadoDiv.innerHTML = '<p style="color: #4f46e5;">🤖 IA analisando perfis NEE...</p>';
    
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
            resultadoDiv.innerHTML = `<div style="background: #fef3c7; padding: 10px; border-radius: 6px; border-left: 4px solid #f59e0b; font-size: 13px; white-space: pre-wrap;">${resposta}</div>
            <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('adaptacao')">✅ Usar esta sugestão</button>`;
        } else {
            const response = await fetch('https://omr-backend-laboratorio.onrender.com/api/ia/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mensagem: prompt })
            });
            const data = await response.json();
            const texto = data.resposta || data.message || JSON.stringify(data);
            resultadoDiv.innerHTML = `<div style="background: #fef3c7; padding: 10px; border-radius: 6px; border-left: 4px solid #f59e0b; font-size: 13px; white-space: pre-wrap;">${texto}</div>
            <button class="btn btn-sm btn-primary" style="margin-top: 8px;" onclick="usarSugestaoIA('adaptacao')">✅ Usar esta sugestão</button>`;
        }
    } catch (e) {
        resultadoDiv.innerHTML = `<p style="color: #dc3545;">Erro: ${e.message}</p>`;
    }
}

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
    
    const matChecks = document.querySelectorAll('.chk-material:checked');
    const matLista = Array.from(matChecks).map(c => c.value);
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
        <div style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e5e7eb;">
            <strong>📅 Data:</strong> ${data}
        </div>
        <div style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e5e7eb;">
            <strong>🎯 Habilidades (AEs):</strong>${aesHTML}
        </div>
        <div style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e5e7eb;">
            <strong>📚 Material:</strong> ${materialFinal}
        </div>
        <div style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e5e7eb;">
            <strong>🛠️ Estratégias:</strong><br><span style="white-space: pre-wrap;">${estrategias}</span>
        </div>
        <div style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e5e7eb;">
            <strong>✅ Avaliação:</strong> ${avaliacao} <em>(${tipoAval})</em>
        </div>
        <div style="margin-bottom: 12px;">
            <strong>🧩 Adaptação NEE:</strong><br><span style="white-space: pre-wrap;">${adaptacao}</span>
        </div>
    `;
    console.log('✅ Resumo gerado');
    
    // 🚨 SOLUÇÃO NUCLEAR: Cria botões flutuantes fixos no final da view
    const viewAula = document.getElementById('view-planejamento-aula');
    if (!viewAula) { console.error('❌ view-planejamento-aula não encontrada!'); return; }
    
    // Remove botões flutuantes antigos se existirem
    const botoesAntigos = document.querySelectorAll('.btn-flutuante-wizard');
    botoesAntigos.forEach(b => b.remove());
    
    // Cria container de botões
    const containerBotoes = document.createElement('div');
    containerBotoes.className = 'btn-flutuante-wizard';
    containerBotoes.style.cssText = 'display: flex; gap: 10px; margin-top: 20px; flex-wrap: wrap; justify-content: center;';
    
    // Cria botão Salvar
    const btnSalvar = document.createElement('button');
    btnSalvar.className = 'btn btn-success btn-flutuante-wizard';
    btnSalvar.textContent = '💾 Salvar Aula';
    btnSalvar.onclick = function() { salvarAulaFinal(); };
    btnSalvar.style.cssText = 'padding: 14px 28px; font-weight: bold; font-size: 16px; border: none; border-radius: 6px; cursor: pointer; background: #10b981; color: white;';
    containerBotoes.appendChild(btnSalvar);
    
    // Cria botão Copiar
    const btnCopiar = document.createElement('button');
    btnCopiar.className = 'btn btn-primary btn-flutuante-wizard';
    btnCopiar.textContent = '📋 Copiar p/ Planilha';
    btnCopiar.onclick = function() { copiarParaPlanilha(); };
    btnCopiar.style.cssText = 'padding: 14px 28px; font-weight: bold; font-size: 16px; border: none; border-radius: 6px; cursor: pointer; background: #3b82f6; color: white;';
    containerBotoes.appendChild(btnCopiar);
    
    // Cria botão Novo Planejamento
    const btnNovo = document.createElement('button');
    btnNovo.className = 'btn btn-secondary btn-flutuante-wizard';
    btnNovo.textContent = '🔄 Novo Planejamento';
    btnNovo.onclick = function() { novoPlanejamento(); };
    btnNovo.style.cssText = 'padding: 14px 28px; font-weight: bold; font-size: 16px; border: none; border-radius: 6px; cursor: pointer; background: #6b7280; color: white;';
    containerBotoes.appendChild(btnNovo);
    
    // Adiciona o container no final da view
    viewAula.appendChild(containerBotoes);
    
    console.log('✅ Botões flutuantes criados e adicionados!');
    console.log('=== FIM gerarResumoFinal ===');
}

async function salvarAulaFinal() {
    console.log('💾 [AULA] Salvando...');
    
    // Helper seguro
    const pegar = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };
    
    const turmaId = parseInt(pegar('w_turma'));
    const data = pegar('w_data');
    const bimestre = parseInt(pegar('w_bimestre'));
    const numAula = parseInt(pegar('w_num_aula')) || 1; // Fallback: se não existir, usa 1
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
        numero_aula: numAula,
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
        // Verifica se já existe aula nesta data/turma (evita duplicar)
        const { data: existente } = await supabase
            .from('plano_aula')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('data', data)
            .eq('numero_aula', numAula)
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

// 📋 COPIAR NO FORMATO CERTO DA PLANILHA (7 linhas × 1 coluna por aula)
function copiarParaPlanilha() {
    const aeIds = JSON.parse(document.getElementById('w_ae_ids').value || '[]');
    const aesTexto = aesDisponiveis
        .filter(ae => aeIds.includes(ae.id))
        .map(ae => `${ae.codigo}: ${ae.titulo}`)
        .join('\n');
    
    const matCheck = Array.from(document.querySelectorAll('.chk-material:checked')).map(c => c.value).join(', ');
    const matDetalhe = document.getElementById('w_material_detalhe').value;
    const materialFinal = `${matCheck} ${matDetalhe ? '(' + matDetalhe + ')' : ''}`.trim();
    
    // Formato: 7 linhas (como na planilha) × 1 coluna (esta aula)
    // Cada linha é separada por ENTER, e dentro da linha não tem TAB (pois é só 1 coluna)
    const linhas = [
        ['Habilidade (Código)', aesTexto],
        ['Descritivo da Habilidade', document.getElementById('w_descritivo').value],
        ['Objeto do Conhecimento', document.getElementById('w_objeto').value],
        ['Estratégias e Recursos', `${materialFinal}\n${document.getElementById('w_estrategias').value}`],
        ['Atividade Avaliativa', document.getElementById('w_avaliacao').value],
        ['Tipo e conteúdo da atividade', document.getElementById('w_tipo_avaliacao').value],
        ['Atividade Adaptada (NEE)', document.getElementById('w_adaptacao').value]
    ];
    
    // Para colar no Google Sheets como 2 colunas (Campo | Conteúdo):
    const textoTabulado = linhas.map(l => l.join('\t')).join('\n');
    
    navigator.clipboard.writeText(textoTabulado).then(() => {
        toast('📋 Copiado! Cole no Google Sheets com Ctrl+V (vai aparecer em 2 colunas: Campo | Conteúdo)', 'success');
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
    
    if (typeof token !== 'undefined' && token && typeof userEmail !== 'undefined' && userEmail) { 
        if (typeof refrescarSessao === 'function') {
            refrescarSessao().then(() => {
                if (typeof mostrarPrincipal === 'function') {
                    mostrarPrincipal(userEmail); 
                }
            });
        }
    }
});