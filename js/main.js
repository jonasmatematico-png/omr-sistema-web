// ========================================================================
// 🔄 NAVEGAÇÃO GLOBAL DO SISTEMA
// ========================================================================
function navegarPara(viewId, btn) {
    // 1. Esconde todas as views
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    
    // 2. Mostra a view selecionada
    document.getElementById(viewId).classList.add('active');
    
    // 3. Atualiza o menu lateral
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    if (btn) btn.classList.add('active');
    
    // 4. Se for a aba de gestão, carrega a lista de usuários (com verificação de segurança)
    if (viewId === 'view-gestao' && typeof carregarListaUsuarios === 'function') {
        carregarListaUsuarios();
    }
} 

// ========================================================================
// 📅 CARREGAR TURMAS NO PLANEJAMENTO BIMESTRAL
// ========================================================================
async function carregarTurmasPlanejamento() {
    const select = document.getElementById('selTurmaPlanejamento');
    if (!select) return; // Se a tela não estiver aberta, não faz nada
    
    select.innerHTML = '<option value="">⏳ Carregando turmas...</option>';
    
    const emailLogado = localStorage.getItem('sb_email');
    if (!emailLogado) {
        select.innerHTML = '<option value="">Erro: usuário não identificado</option>';
        return;
    }

    try {
        // Usa o mesmo endpoint do backend que já funciona no Diagnóstico
        const response = await fetch(`https://omr-backend-laboratorio.onrender.com/api/turmas?email=${encodeURIComponent(emailLogado)}`);
        const resultado = await response.json();
        
        select.innerHTML = '<option value="">-- Selecione a turma --</option>';
        
        if (resultado.sucesso && resultado.turmas) {
            resultado.turmas.forEach(turma => {
                select.innerHTML += `<option value="${turma.id}">${turma.nome}</option>`;
            });
            console.log(`✅ ${resultado.turmas.length} turmas carregadas no Planejamento!`);
        } else {
            select.innerHTML = '<option value="">Nenhuma turma encontrada</option>';
        }
    } catch (e) {
        console.error('❌ Erro ao carregar turmas:', e);
        select.innerHTML = '<option value="">Erro de conexão</option>';
    }
}

// ========================================================================
// 🎯 CARREGAR APRENDIZAGENS ESSENCIAIS (AEs) + PLANEJAMENTO SALVO
// ========================================================================
async function carregarAEsPlanejamento() {
    const container = document.getElementById('listaAEsPlanejamento');
    const selTurma = document.getElementById('selTurmaPlanejamento');
    const selAno = document.getElementById('selAnoPlanejamento');
    const selBimestre = document.getElementById('selBimestrePlanejamento');
    const obsField = document.getElementById('obsPlanejamento');
    
    if (!container || !selTurma || !selAno || !selBimestre) return;
    
    const turmaId = parseInt(selTurma.value);
    const ano = parseInt(selAno.value);
    const bimestre = parseInt(selBimestre.value);
    const professorId = getUsuarioLogadoId();
    
    if (!turmaId || !ano || !bimestre || !professorId) {
        container.innerHTML = '<p style="text-align: center; color: #888;">Selecione turma, ano e bimestre para carregar as AEs...</p>';
        return;
    }
    
    container.innerHTML = '<p style="text-align: center; color: #4f46e5;">⏳ Carregando...</p>';
    
    try {
        // 1. Busca o planejamento existente (se houver)
        const { data: planejamentoExistente, error: errorPlan } = await supabase
            .from('planejamentos')
            .select('*')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', ano)
            .eq('bimestre', bimestre)
            .maybeSingle();
        
        if (errorPlan) {
            console.error('⚠️ Erro ao buscar planejamento:', errorPlan);
        }
        
        // 2. Busca as AEs do currículo
        const { data: aes, error: errorAE } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, unidade_tematica, habilidade_bncc, escopo_resumido, prioridade_saeb')
            .eq('ano', ano)
            .eq('bimestre', bimestre)
            .order('codigo', { ascending: true });
        
        if (errorAE) throw errorAE;
        
        if (!aes || aes.length === 0) {
            container.innerHTML = '<p style="color: #888; text-align: center;">Nenhuma AE encontrada para este ano/bimestre.</p>';
            return;
        }
        
        // 3. Pega as AEs já marcadas no planejamento existente
        let aesMarcadasIds = [];
        if (planejamentoExistente && planejamentoExistente.aprendizagens_essenciais) {
            try {
                const aesObj = JSON.parse(planejamentoExistente.aprendizagens_essenciais);
                aesMarcadasIds = aesObj.map(a => parseInt(a.id));
            } catch (e) {
                console.error('Erro ao parsear AEs salvas:', e);
            }
        }
        
        // 4. Preenche o campo de observações se existir
        if (obsField && planejamentoExistente) {
            obsField.value = planejamentoExistente.observacoes || '';
        }
        
        // 5. Monta o HTML das AEs (agrupadas por unidade temática)
        const agrupadas = {};
        aes.forEach(ae => {
            const tema = ae.unidade_tematica || 'Outros';
            if (!agrupadas[tema]) agrupadas[tema] = [];
            agrupadas[tema].push(ae);
        });
        
        let html = '';
        let contador = 0;
        
        // Banner de status
        if (planejamentoExistente) {
            const statusCor = planejamentoExistente.status === 'finalizado' ? '#10b981' : '#f59e0b';
            const statusTexto = planejamentoExistente.status === 'finalizado' ? '✅ FINALIZADO' : '📝 RASCUNHO';
            html += `
            <div style="background: ${statusCor}20; border-left: 4px solid ${statusCor}; padding: 10px; border-radius: 6px; margin-bottom: 16px; font-weight: bold; color: ${statusCor};">
                ${statusTexto} — Planejamento já existe para esta combinação
            </div>`;
        }
        
        Object.keys(agrupadas).sort().forEach(tema => {
            html += `<div style="margin-bottom: 16px;">`;
            html += `<h4 style="color: #4f46e5; margin: 0 0 8px 0; font-size: 14px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px;">📚 ${tema}</h4>`;
            
            agrupadas[tema].forEach(ae => {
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
        console.log(`✅ ${contador} AEs carregadas (${aesMarcadasIds.length} já marcadas)`);
        
    } catch (e) {
        console.error('❌ Erro crítico:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Falha de conexão.</p>';
    }
}

// ========================================================================
// 📄 GERAR PDF DO PLANEJAMENTO BIMESTRAL (MODO PAISAGEM - A4 HORIZONTAL)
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
    
    // Pega as AEs marcadas
    const checkboxes = document.querySelectorAll('.ae-checkbox:checked');
    const aesMarcadas = Array.from(checkboxes).map(cb => ({
        id: parseInt(cb.value),
        codigo: cb.dataset.codigo
    }));
    
    if (aesMarcadas.length === 0) {
        toast('Selecione pelo menos uma AE!', 'error');
        return;
    }
    
    // Busca os detalhes das AEs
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
    
    // Busca o nome da turma
    const { data: turmaData } = await supabase
        .from('turmas')
        .select('nome, ano, serie')
        .eq('id', turmaId)
        .single();
    
    const nomeTurma = turmaData ? `${turmaData.serie || turmaData.ano}º ${turmaData.nome}` : `Turma ${turmaId}`;
    const bimestreTexto = ['1º', '2º', '3º', '4º'][bimestre - 1] + ' Bimestre';
    const dataHoje = new Date().toLocaleDateString('pt-BR');
    
    // Agrupa por unidade temática
    const agrupadas = {};
    aesDetalhes.forEach(ae => {
        const tema = ae.unidade_tematica || 'Outros';
        if (!agrupadas[tema]) agrupadas[tema] = [];
        agrupadas[tema].push(ae);
    });
    
    // Monta o HTML otimizado para PAISAGEM (A4 horizontal)
    let html = `
    <style>
        body { 
            font-family: 'Times New Roman', serif; 
            color: #000; 
            margin: 0; 
            padding: 0;
        }
        .pdf-container {
            padding: 15px;
            width: 277mm; /* 297mm - 20mm de margens */
            margin: 0 auto;
        }
        .pdf-header {
            text-align: center;
            border-bottom: 3px double #000;
            padding-bottom: 10px;
            margin-bottom: 15px;
            page-break-after: avoid;
        }
        .pdf-header h2 {
            margin: 0;
            font-size: 12px;
            letter-spacing: 1px;
        }
        .pdf-header h3 {
            margin: 4px 0;
            font-size: 14px;
            font-weight: bold;
        }
        .pdf-header p {
            margin: 8px 0 0 0;
            font-size: 15px;
            font-weight: bold;
        }
        .pdf-info-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            font-size: 11px;
            page-break-inside: avoid;
        }
        .pdf-info-table td {
            padding: 5px 8px;
            border: 1px solid #000;
        }
        .pdf-section-title {
            color: #4f46e5;
            border-bottom: 2px solid #4f46e5;
            padding-bottom: 4px;
            margin-top: 15px;
            margin-bottom: 10px;
            font-size: 14px;
            page-break-after: avoid;
        }
        .pdf-tema-title {
            margin-top: 12px;
            margin-bottom: 6px;
            color: #008080;
            font-size: 12px;
            font-weight: bold;
            page-break-after: avoid;
        }
        .pdf-ae-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
            font-size: 10px;
            page-break-inside: auto;
        }
        .pdf-ae-table tr {
            page-break-inside: avoid;
            page-break-after: auto;
        }
        .pdf-ae-table th {
            border: 1px solid #000;
            padding: 4px 6px;
            text-align: left;
            background: #f0f0f0;
            font-size: 10px;
            font-weight: bold;
        }
        .pdf-ae-table td {
            border: 1px solid #000;
            padding: 4px 6px;
            vertical-align: top;
        }
        .pdf-col-codigo { width: 70px; font-family: monospace; font-weight: bold; }
        .pdf-col-bncc { width: 100px; font-size: 9px; }
        .pdf-col-escopo { width: 200px; font-size: 9px; color: #555; }
        .pdf-obs-box {
            border: 1px solid #000;
            padding: 10px;
            min-height: 50px;
            font-size: 11px;
            white-space: pre-wrap;
            page-break-inside: avoid;
        }
        .pdf-signature {
            margin-top: 30px;
            text-align: center;
            font-size: 10px;
            color: #333;
            page-break-inside: avoid;
        }
    </style>
    
    <div class="pdf-container">
        <div class="pdf-header">
            <h2>SECRETARIA MUNICIPAL DA EDUCAÇÃO DE BATATAIS</h2>
            <h3>EMEB PROFESSORA ESTHER VIANNA BOLOGNA</h3>
            <p>PLANEJAMENTO BIMESTRAL - ${bimestreTexto} ${ano}</p>
        </div>
        
        <table class="pdf-info-table">
            <tr>
                <td style="width: 33%;"><strong>Professor(a):</strong> ${emailProfessor}</td>
                <td style="width: 33%;"><strong>Turma:</strong> ${nomeTurma}</td>
                <td style="width: 34%;"><strong>Bimestre:</strong> ${bimestreTexto}</td>
            </tr>
            <tr>
                <td colspan="3"><strong>Data de emissão:</strong> ${dataHoje}</td>
            </tr>
        </table>
        
        <h3 class="pdf-section-title">🎯 APRENDIZAGENS ESSENCIAIS SELECIONADAS (${aesDetalhes.length} AEs)</h3>
    `;
    
    Object.keys(agrupadas).sort().forEach(tema => {
        html += `<h4 class="pdf-tema-title">📚 ${tema}</h4>`;
        html += `<table class="pdf-ae-table">
            <thead>
                <tr>
                    <th class="pdf-col-codigo">Código</th>
                    <th>Descrição / Título</th>
                    <th class="pdf-col-bncc">Habilidade BNCC</th>
                    <th class="pdf-col-escopo">Escopo / Aulas</th>
                </tr>
            </thead>
            <tbody>`;
        
        agrupadas[tema].forEach(ae => {
            html += `<tr>
                <td class="pdf-col-codigo">${ae.codigo || ''}</td>
                <td>${ae.titulo || 'Sem descrição'}</td>
                <td class="pdf-col-bncc">${ae.habilidade_bncc || '-'}</td>
                <td class="pdf-col-escopo">${ae.escopo_resumido || '-'}</td>
            </tr>`;
        });
        
        html += `</tbody></table>`;
    });
    
    if (obs.value) {
        html += `
        <h3 class="pdf-section-title">📝 OBSERVAÇÕES DO PROFESSOR</h3>
        <div class="pdf-obs-box">${obs.value}</div>
        `;
    }
    
    html += `
        <div class="pdf-signature">
            <p>_______________________________________________</p>
            <p><strong>${emailProfessor}</strong></p>
            <p>Professor(a) Responsável</p>
        </div>
    </div>`;
    
    // Gera o PDF em MODO PAISAGEM
    try {
        toast('📄 Gerando PDF em modo paisagem...', 'info');
        
        const element = document.createElement('div');
        element.innerHTML = html;
        element.style.width = '277mm'; // Largura útil do A4 paisagem (297 - 20mm margens)
        element.style.background = 'white';
        document.body.appendChild(element);
        
        const opt = {
            margin: [10, 10, 10, 10], // top, left, bottom, right em mm
            filename: `Planejamento_${bimestreTexto.replace(' ', '_')}_${ano}_${nomeTurma.replace(/\s+/g, '_')}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2,
                useCORS: true,
                letterRendering: true,
                scrollY: 0,
                windowWidth: element.scrollWidth
            },
            jsPDF: { 
                unit: 'mm', 
                format: 'a4', 
                orientation: 'landscape', // 🌄 MODO PAISAGEM!
                compress: true
            },
            pagebreak: { 
                mode: ['avoid-all', 'css', 'legacy'],
                before: '.pdf-tema-title',
                after: '.pdf-section-title',
                avoid: ['tr', 'th', '.pdf-ae-table', '.pdf-header', '.pdf-signature']
            }
        };
        
        await html2pdf().set(opt).from(element).save();
        document.body.removeChild(element);
        
        toast('✅ PDF gerado em modo paisagem!', 'success');
    } catch (e) {
        console.error('❌ Erro ao gerar PDF:', e);
        toast('Erro ao gerar PDF: ' + e.message, 'error');
        if (document.body.contains(element)) {
            document.body.removeChild(element);
        }
    }
}

// ========================================================================
// 📄 FINALIZAR PLANEJAMENTO (salva + gera PDF)
// ========================================================================
async function finalizarPlanejamento() {
    // Primeiro salva como finalizado
    await salvarPlanejamento('finalizado');
    
    // Aguarda 1 segundo e gera o PDF
    setTimeout(() => {
        gerarPDFPlanejamento();
    }, 1000);
}

// ========================================================================
// 💾 SALVAR PLANEJAMENTO BIMESTRAL (VERSÃO CORRIGIDA)
// ========================================================================
async function salvarPlanejamento(status) {
    const selTurma = document.getElementById('selTurmaPlanejamento');
    const selAno = document.getElementById('selAnoPlanejamento');
    const selBimestre = document.getElementById('selBimestrePlanejamento');
    const obs = document.getElementById('obsPlanejamento');
    
    const turmaId = parseInt(selTurma.value);  // ✅ Converte para número
    const ano = parseInt(selAno.value);
    const bimestre = parseInt(selBimestre.value);
    const professorId = getUsuarioLogadoId();
    
    console.log('🔍 DEBUG - Dados do formulário:', { turmaId, ano, bimestre, professorId });
    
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
        id: parseInt(cb.value),  // ✅ Converte para número
        codigo: cb.dataset.codigo
    }));
    
    console.log('🔍 DEBUG - AEs marcadas:', aesMarcadas.length);
    
    if (aesMarcadas.length === 0 && status === 'finalizado') {
        toast('Selecione pelo menos uma AE para finalizar!', 'error');
        return;
    }
    
    try {
        // ✅ Busca sem .single() para não dar erro quando não existe
        const { data: existentes, error: errorBusca } = await supabase
            .from('planejamentos')
            .select('id')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .eq('ano_letivo', ano)
            .eq('bimestre', bimestre);
        
        if (errorBusca) {
            console.error('❌ Erro na busca:', errorBusca);
            toast('Erro ao verificar planejamento existente: ' + errorBusca.message, 'error');
            return;
        }
        
        const existente = existentes && existentes.length > 0 ? existentes[0] : null;
        console.log('🔍 DEBUG - Planejamento existente:', existente);
        
        const dadosPlanejamento = {
            professor_id: professorId,
            turma_id: turmaId,
            ano_letivo: ano,
            bimestre: bimestre,
            aprendizagens_essenciais: JSON.stringify(aesMarcadas),
            observacoes: obs.value || '',
            status: status,
            updated_at: new Date().toISOString()
        };
        
        let response;
        if (existente) {
            console.log('✏️ Atualizando planejamento existente ID:', existente.id);
            response = await supabase
                .from('planejamentos')
                .update(dadosPlanejamento)
                .eq('id', existente.id)
                .select();
        } else {
            console.log('➕ Criando novo planejamento');
            response = await supabase
                .from('planejamentos')
                .insert([dadosPlanejamento])
                .select();
        }
        
        if (response.error) {
            console.error('❌ Erro ao salvar:', response.error);
            toast('Erro ao salvar: ' + response.error.message, 'error');
            return;
        }
        
        console.log('✅ Salvamento bem-sucedido:', response.data);
        toast(`✅ Planejamento ${status === 'finalizado' ? 'finalizado' : 'salvo como rascunho'}!`, 'success');
        
    } catch (e) {
        console.error('❌ Erro crítico:', e);
        toast('Falha ao salvar: ' + e.message, 'error');
    }
}


// ========================================================================
// 🚀 INICIALIZAÇÃO SEGURA (DEVE FICAR FORA DE QUALQUER FUNÇÃO)
// ========================================================================
document.addEventListener('DOMContentLoaded', function() {
    console.log("🟢 Página carregada. Iniciando sistema...");
    
    // Verifica se as variáveis existem antes de usá-las para evitar erros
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