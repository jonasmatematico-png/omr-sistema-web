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
// 📄 GERAR PDF DO PLANEJAMENTO BIMESTRAL (MODO PROFISSIONAL - window.print)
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
    
    // Monta o HTML completo
    let html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Planejamento Bimestral - ${bimestreTexto} ${ano}</title>
        <style>
            @page {
                size: A4 landscape;
                margin: 15mm;
            }
            * { box-sizing: border-box; }
            body {
                font-family: 'Times New Roman', serif;
                color: #000;
                margin: 0;
                padding: 0;
                background: white;
            }
            .container {
                max-width: 100%;
                margin: 0 auto;
            }
            .header {
                text-align: center;
                border-bottom: 3px double #000;
                padding-bottom: 12px;
                margin-bottom: 20px;
            }
            .header h2 { margin: 0; font-size: 13px; letter-spacing: 1px; }
            .header h3 { margin: 6px 0; font-size: 16px; font-weight: bold; }
            .header p { margin: 10px 0 0 0; font-size: 17px; font-weight: bold; }
            .info-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 20px;
                font-size: 12px;
            }
            .info-table td {
                padding: 8px 10px;
                border: 1px solid #000;
            }
            .section-title {
                color: #4f46e5;
                border-bottom: 2px solid #4f46e5;
                padding-bottom: 5px;
                margin-top: 20px;
                margin-bottom: 12px;
                font-size: 15px;
            }
            .tema-title {
                margin-top: 15px;
                margin-bottom: 8px;
                color: #008080;
                font-size: 13px;
                font-weight: bold;
                page-break-after: avoid;
            }
            .ae-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 12px;
                font-size: 11px;
                page-break-inside: auto;
            }
            .ae-table tr {
                page-break-inside: avoid;
                page-break-after: auto;
            }
            .ae-table th {
                border: 1px solid #000;
                padding: 6px 8px;
                text-align: left;
                background: #f0f0f0;
                font-size: 11px;
                font-weight: bold;
            }
            .ae-table td {
                border: 1px solid #000;
                padding: 6px 8px;
                vertical-align: top;
            }
            .col-codigo { width: 70px; font-family: monospace; font-weight: bold; }
            .col-bncc { width: 110px; font-size: 10px; }
            .col-escopo { font-size: 10px; color: #555; }
            .obs-box {
                border: 1px solid #000;
                padding: 12px;
                min-height: 60px;
                font-size: 12px;
                white-space: pre-wrap;
                page-break-inside: avoid;
            }
            .signature {
                margin-top: 40px;
                text-align: center;
                font-size: 11px;
                page-break-inside: avoid;
            }
            .btn-area {
                text-align: center;
                margin: 20px 0;
                padding: 15px;
                background: #f0f4ff;
                border-radius: 8px;
            }
            .btn-imprimir {
                background: #4f46e5;
                color: white;
                border: none;
                padding: 12px 30px;
                font-size: 14px;
                font-weight: bold;
                border-radius: 6px;
                cursor: pointer;
                margin: 0 5px;
            }
            .btn-imprimir:hover { background: #4338ca; }
            .btn-fechar {
                background: #6b7280;
                color: white;
                border: none;
                padding: 12px 30px;
                font-size: 14px;
                font-weight: bold;
                border-radius: 6px;
                cursor: pointer;
                margin: 0 5px;
            }
            .aviso {
                color: #4f46e5;
                font-size: 13px;
                margin-bottom: 15px;
            }
            @media print {
                .btn-area { display: none !important; }
                .aviso { display: none !important; }
                body { margin: 0; }
            }
        </style>
    </head>
    <body>
        <div class="btn-area">
            <p class="aviso">📄 <strong>Pré-visualização do PDF</strong> — Clique em "Salvar como PDF" ou "Imprimir" para gerar</p>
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
                <tr>
                    <td colspan="3"><strong>Data de emissão:</strong> ${dataHoje}</td>
                </tr>
            </table>
            
            <h3 class="section-title">🎯 APRENDIZAGENS ESSENCIAIS SELECIONADAS (${aesDetalhes.length} AEs)</h3>
    `;
    
    Object.keys(agrupadas).sort().forEach(tema => {
        html += `<h4 class="tema-title">📚 ${tema}</h4>`;
        html += `<table class="ae-table">
            <thead>
                <tr>
                    <th class="col-codigo">Código</th>
                    <th>Descrição / Título</th>
                    <th class="col-bncc">Habilidade BNCC</th>
                    <th class="col-escopo">Escopo / Aulas</th>
                </tr>
            </thead>
            <tbody>`;
        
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
        html += `
        <h3 class="section-title">📝 OBSERVAÇÕES DO PROFESSOR</h3>
        <div class="obs-box">${obs.value}</div>
        `;
    }
    
    html += `
            <div class="signature">
                <p>_______________________________________________</p>
                <p><strong>${emailProfessor}</strong></p>
                <p>Professor(a) Responsável</p>
            </div>
        </div>
    </body>
    </html>`;
    
    // Abre uma nova janela com o HTML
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
// ⚡ TELA "HOJE" - FLUXO DIÁRIO (REGISTRO EM 20 SEGUNDOS)
// ========================================================================

async function carregarTelaHoje() {
    const professorId = getUsuarioLogadoId();
    if (!professorId) return;

    // 1. Define a data de hoje como padrão
    const hoje = new Date().toISOString().split('T')[0];
    document.getElementById('regData').value = hoje;

    // 2. Carrega as turmas do professor no select
    // Quando o professor muda a AE, preenche as habilidades
document.getElementById('regAE')?.addEventListener('change', async function() {
    const aeId = this.value;
    const habilidadesField = document.getElementById('regHabilidades');
    
    if (!aeId) {
        habilidadesField.value = '';
        return;
    }

    try {
        const { data: ae } = await supabase
            .from('aprendizagens_essenciais')
            .select('habilidade_bncc, titulo')
            .eq('id', parseInt(aeId))
            .single();

        if (ae) {
            habilidadesField.value = ae.habilidade_bncc || 'Não informada';
        }
    } catch (e) {
        console.error('Erro ao buscar habilidades:', e);
    }
});

    // 3. Carrega resumo da semana e últimos registros
    carregarResumoSemana(professorId);
    carregarUltimosRegistros(professorId);
}

// Quando o professor muda a turma, carrega as AEs do planejamento atual
document.getElementById('regTurma')?.addEventListener('change', async function() {
    const turmaId = this.value;
    const selAE = document.getElementById('regAE');
    const professorId = getUsuarioLogadoId();
    
    if (!turmaId || !professorId) {
        selAE.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
        return;
    }

    selAE.innerHTML = '<option value="">⏳ Buscando AEs do planejamento...</option>';

    try {
        // Busca o planejamento FINALIZADO ou RASCUNHO mais recente desta turma
        const { data: planejamento } = await supabase
            .from('planejamentos')
            .select('aprendizagens_essenciais')
            .eq('professor_id', professorId)
            .eq('turma_id', parseInt(turmaId))
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        if (planejamento && planejamento.aprendizagens_essenciais) {
            const aesMarcadas = JSON.parse(planejamento.aprendizagens_essenciais);
            
            // Busca os detalhes dessas AEs
            const ids = aesMarcadas.map(a => a.id);
            const { data: detalhes } = await supabase
                .from('aprendizagens_essenciais')
                .select('id, codigo, titulo')
                .in('id', ids)
                .order('codigo', { ascending: true });

            selAE.innerHTML = '<option value="">-- Selecione a AE trabalhada --</option>';
            if (detalhes) {
                detalhes.forEach(ae => {
                    selAE.innerHTML += `<option value="${ae.id}">${ae.codigo} - ${ae.titulo.substring(0, 60)}...</option>`;
                });
            }
        } else {
            selAE.innerHTML = '<option value="">⚠️ Nenhum planejamento encontrado para esta turma</option>';
        }
    } catch (e) {
        console.error('Erro ao carregar AEs:', e);
        selAE.innerHTML = '<option value="">Erro ao carregar</option>';
    }
});

async function salvarRegistroRapido() {
    const professorId = getUsuarioLogadoId();
    const data = document.getElementById('regData').value;
    const turmaId = parseInt(document.getElementById('regTurma').value);
    const numeroAula = parseInt(document.getElementById('regNumeroAula').value) || 1;
    const aeId = document.getElementById('regAE').value ? parseInt(document.getElementById('regAE').value) : null;
    const habilidades = document.getElementById('regHabilidades').value;
    const conteudo = document.getElementById('regConteudo').value;
    const objetivos = document.getElementById('regObjetivos').value;
    const metodologia = document.getElementById('regMetodologia').value;
    const recursos = document.getElementById('regRecursos').value;
    const totalAlunos = parseInt(document.getElementById('regTotalAlunos').value) || 0;
    const presentes = parseInt(document.getElementById('regPresentes').value) || 0;
    const ausentes = parseInt(document.getElementById('regAusentes').value) || 0;
    const avaliacao = document.getElementById('regAvaliacao').value;
    const tarefas = document.getElementById('regTarefas').value;
    const dificuldades = document.getElementById('regDificuldades').value;
    const encaminhamentos = document.getElementById('regEncaminhamentos').value;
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
            ae_id: aeId,
            conteudo_trabalhado: conteudo,
            objetivos: objetivos,
            recursos_utilizados: metodologia + (recursos ? ' | Recursos: ' + recursos : ''),
            total_alunos: totalAlunos,
            alunos_presentes: presentes,
            alunos_ausentes: ausentes,
            dificuldades_observadas: dificuldades,
            encaminhamentos: encaminhamentos,
            status: status,
            created_at: new Date().toISOString()
        }]);

        if (error) throw error;

        toast('✅ Registro de aula salvo com sucesso!', 'success');
        
        // Limpa o formulário
        document.getElementById('regAE').value = '';
        document.getElementById('regHabilidades').value = '';
        document.getElementById('regConteudo').value = '';
        document.getElementById('regObjetivos').value = '';
        document.getElementById('regMetodologia').value = '';
        document.getElementById('regRecursos').value = '';
        document.getElementById('regAvaliacao').value = '';
        document.getElementById('regTarefas').value = '';
        document.getElementById('regDificuldades').value = '';
        document.getElementById('regEncaminhamentos').value = '';
        
        // Atualiza a tela
        carregarResumoSemana(professorId);
        carregarUltimosRegistros(professorId);

    } catch (e) {
        console.error('Erro ao salvar registro:', e);
        toast('Erro ao registrar: ' + e.message, 'error');
    }
}

async function carregarUltimosRegistros(professorId) {
    const container = document.getElementById('listaUltimosRegistros');
    if (!container) return;
    
    container.innerHTML = '<p style="text-align:center; color:#888;">⏳ Carregando histórico...</p>';

    try {
        // Tenta buscar com os detalhes (JOIN)
        const { data, error } = await supabase
            .from('registro_aula')
            .select(`
                *,
                turmas (nome),
                aprendizagens_essenciais (codigo)
            `)
            .eq('professor_id', professorId)
            .order('data_aula', { ascending: false })
            .limit(5);

        if (error) {
            console.warn('⚠️ Erro no JOIN, tentando busca simplificada:', error);
            
            // PLANO B: Busca simplificada sem JOIN se o primeiro falhar
            const { data: dataSimples, error: errorSimples } = await supabase
                .from('registro_aula')
                .select('*')
                .eq('professor_id', professorId)
                .order('data_aula', { ascending: false })
                .limit(5);
                
            if (errorSimples) throw errorSimples;
            renderizarRegistros(dataSimples, container, false);
            return;
        }

        renderizarRegistros(data, container, true);

    } catch (e) {
        console.error('❌ Erro ao carregar últimos registros:', e);
        container.innerHTML = '<p style="text-align:center; color:#dc3545;">Erro ao carregar histórico.</p>';
    }
}

// Função auxiliar para desenhar a lista na tela
function renderizarRegistros(data, container, comDetalhes) {
    if (data && data.length > 0) {
        container.innerHTML = data.map(reg => {
            const dataFormatada = new Date(reg.data_aula).toLocaleDateString('pt-BR');
            const statusIcon = reg.status === 'registrado' ? '✅' : '⚠️';
            
            // Se tiver detalhes do JOIN, usa o nome. Se não, mostra o ID.
            const nomeTurma = (comDetalhes && reg.turmas) ? reg.turmas.nome : `Turma (ID: ${reg.turma_id})`;
            
            const aeTexto = (comDetalhes && reg.aprendizagens_essenciais) 
                ? `<br><small style="color:#4f46e5; font-weight:bold;">🎯 AE: ${reg.aprendizagens_essenciais.codigo}</small>` 
                : '';
            
            return `
            <div style="background: #f9fafb; padding: 10px; border-radius: 6px; margin-bottom: 8px; border-left: 4px solid ${reg.status === 'registrado' ? '#10b981' : '#f59e0b'};">
                <div style="display:flex; justify-content:space-between; font-weight:bold; font-size:13px;">
                    <span>${statusIcon} ${dataFormatada} — ${nomeTurma}</span>
                </div>
                <div style="font-size:12px; color:#555; margin-top:4px;">
                    ${aeTexto}
                    ${reg.dificuldades_observadas ? `<br>📌 <em>${reg.dificuldades_observadas}</em>` : ''}
                </div>
            </div>`;
        }).join('');
    } else {
        container.innerHTML = '<p style="text-align:center; color:#888; padding: 20px;">Nenhum registro ainda.<br>Seja o primeiro a registrar uma aula!</p>';
    }
}

async function carregarResumoSemana(professorId) {
    // Contagem simples de aulas registradas nos últimos 7 dias
    const seteDiasAtras = new Date();
    seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);
    
    try {
        const { count, error } = await supabase
            .from('registro_aula')
            .select('*', { count: 'exact', head: true })
            .eq('professor_id', professorId)
            .gte('data_aula', seteDiasAtras.toISOString().split('T')[0]);
            
        if (!error) {
            document.getElementById('statAulasSemana').textContent = count || 0;
        }
        
        // Contagem de pendências (status remarcado)
        const { count: countPend } = await supabase
            .from('registro_aula')
            .select('*', { count: 'exact', head: true })
            .eq('professor_id', professorId)
            .eq('status', 'remarcado');
            
        if (!error) {
            document.getElementById('statPendencias').textContent = countPend || 0;
        }
    } catch (e) {
        console.error('Erro no resumo:', e);
    }
}

// ========================================================================
// ⚡ TELA HOJE — CARREGAMENTO COM RASTREADORES (DEBUG)
// ========================================================================

async function carregarTelaHoje() {
    console.log('📅 [DIÁRIO] Abrindo Tela Hoje...');
    const professorId = typeof getUsuarioLogadoId === 'function' ? getUsuarioLogadoId() : localStorage.getItem('sb_uid');
    
    const regData = document.getElementById('regData');
    const regTurma = document.getElementById('regTurma');
    
    if (regData) {
        const hoje = new Date().toISOString().split('T')[0];
        regData.value = hoje;
    }

    if (regTurma) {
        regTurma.innerHTML = '<option value="">⏳ Carregando turmas...</option>';
        try {
            // Tenta usar a função global do sistema primeiro
            if (typeof carregarTurmasPermitidas === 'function') {
                await carregarTurmasPermitidas('regTurma');
            }
            
            // Fallback se não funcionar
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
            
            // Atualiza card
            const total = Array.from(regTurma.options).filter(o => o.value).length;
            const stat = document.getElementById('statTurmasAtivas');
            if (stat) stat.textContent = total;

            // Liga o evento de mudança
            regTurma.onchange = carregarAEsDiarioPorTurma;
            
        } catch (e) {
            console.error('❌ [DIÁRIO] Erro ao carregar turmas:', e);
        }
    }

    // Liga o evento de preenchimento automático
    const regAE = document.getElementById('regAE');
    if (regAE) {
        regAE.onchange = preencherDadosAEDiario;
    }

    if (professorId) {
        if (typeof carregarResumoSemana === 'function') carregarResumoSemana(professorId);
        if (typeof carregarUltimosRegistros === 'function') carregarUltimosRegistros(professorId);
    }
}

// ========================================================================
// 🎯 BUSCAR AEs DO PLANEJAMENTO (VERSÃO DETETIVE)
// ========================================================================
async function carregarAEsDiarioPorTurma() {
    console.log('🔍 [DIÁRIO] Iniciando busca de AEs...');
    
    const regTurma = document.getElementById('regTurma');
    const selAE = document.getElementById('regAE');
    const professorId = typeof getUsuarioLogadoId === 'function' ? getUsuarioLogadoId() : localStorage.getItem('sb_uid');

    if (!regTurma || !selAE || !professorId) {
        console.error('❌ [DIÁRIO] Elementos ou ID do professor não encontrados!');
        return;
    }

    const turmaId = parseInt(regTurma.value);
    console.log('🔍 [DIÁRIO] Turma ID:', turmaId, '| Professor ID:', professorId);

    if (!turmaId) {
        selAE.innerHTML = '<option value="">Selecione a turma primeiro...</option>';
        return;
    }

    selAE.innerHTML = '<option value="">⏳ Buscando planejamento...</option>';

    try {
        // 1. Busca o planejamento
        console.log('🔍 [DIÁRIO] Consultando Supabase...');
        const { data: planejamento, error: errPlan } = await supabase
            .from('planejamentos')
            .select('aprendizagens_essenciais')
            .eq('professor_id', professorId)
            .eq('turma_id', turmaId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (errPlan) {
            console.error('❌ [DIÁRIO] Erro no Supabase:', errPlan);
            selAE.innerHTML = '<option value="">Erro ao buscar planejamento</option>';
            return;
        }

        console.log('🔍 [DIÁRIO] Planejamento encontrado:', planejamento);

        if (!planejamento || !planejamento.aprendizagens_essenciais) {
            selAE.innerHTML = '<option value="">⚠️ Nenhum planejamento encontrado. Vá em "Planejamento Bimestral" e salve um para esta turma!</option>';
            return;
        }

        // 2. Processa as AEs
        let aesMarcadas = [];
        try {
            aesMarcadas = JSON.parse(planejamento.aprendizagens_essenciais);
        } catch (e) {
            console.error('❌ [DIÁRIO] Erro ao ler JSON:', e);
        }

        const ids = aesMarcadas.map(a => parseInt(a.id)).filter(Boolean);
        console.log('🔍 [DIÁRIO] IDs das AEs marcadas:', ids);

        if (!ids.length) {
            selAE.innerHTML = '<option value="">⚠️ Planejamento existe, mas nenhuma AE foi marcada nele.</option>';
            return;
        }

        // 3. Busca os detalhes das AEs
        const { data: aes, error: errAEs } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, habilidade_bncc, escopo_resumido')
            .in('id', ids)
            .order('codigo', { ascending: true });

        if (errAEs) {
            console.error('❌ [DIÁRIO] Erro ao buscar detalhes das AEs:', errAEs);
            return;
        }

        console.log('✅ [DIÁRIO] AEs carregadas com sucesso:', aes);

        // 4. Preenche o select
        selAE.innerHTML = '<option value="">-- Selecione a AE trabalhada --</option>';
        aes.forEach(ae => {
            const opt = document.createElement('option');
            opt.value = ae.id;
            opt.textContent = `${ae.codigo} - ${(ae.titulo || '').substring(0, 80)}...`;
            // Guardamos os dados no option para preencher os campos de texto depois!
            opt.dataset.bncc = ae.habilidade_bncc || '';
            opt.dataset.titulo = ae.titulo || '';
            opt.dataset.escopo = ae.escopo_resumido || '';
            selAE.appendChild(opt);
        });

    } catch (e) {
        console.error('❌ [DIÁRIO] Erro crítico:', e);
        selAE.innerHTML = '<option value="">Erro crítico ao carregar</option>';
    }
}

// ========================================================================
// 📚 AUTOMATIZAÇÃO: PREENCHER CAMPOS AO SELECIONAR A AE
// ========================================================================
function preencherDadosAEDiario() {
    console.log('📝 [DIÁRIO] Preenchendo campos automaticamente...');
    const selAE = document.getElementById('regAE');
    if (!selAE) return;

    const option = selAE.options[selAE.selectedIndex];
    if (!option || !option.value) return;

    const habilidades = document.getElementById('regHabilidades');
    const conteudo = document.getElementById('regConteudo');
    const objetivos = document.getElementById('regObjetivos');

    // Preenche automaticamente!
    if (habilidades) habilidades.value = option.dataset.bncc || '';
    
    // Só preenche se o campo estiver vazio (para não sobrescrever se o professor já digitou algo)
    if (conteudo && !conteudo.value) conteudo.value = option.dataset.escopo || '';
    if (objetivos && !objetivos.value) objetivos.value = option.dataset.titulo || '';
    
    console.log('✅ [DIÁRIO] Campos preenchidos!');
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