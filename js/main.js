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
// 🎯 CARREGAR APRENDIZAGENS ESSENCIAIS (AEs) NO PLANEJAMENTO
// ========================================================================
async function carregarAEsPlanejamento() {
    const container = document.getElementById('listaAEsPlanejamento');
    const selTurma = document.getElementById('selTurmaPlanejamento');
    const selAno = document.getElementById('selAnoPlanejamento');
    const selBimestre = document.getElementById('selBimestrePlanejamento');
    
    if (!container || !selTurma || !selAno || !selBimestre) return;
    
    const turmaId = selTurma.value;
    const ano = parseInt(selAno.value);
    const bimestre = parseInt(selBimestre.value);
    
    if (!turmaId || !ano || !bimestre) {
        container.innerHTML = '<p style="text-align: center; color: #888;">Selecione turma, ano e bimestre para carregar as AEs...</p>';
        return;
    }
    
    container.innerHTML = '<p style="text-align: center; color: #4f46e5;">⏳ Carregando Aprendizagens Essenciais...</p>';
    
    try {
        // Busca as AEs no Supabase filtrando por ano e bimestre
        const { data: aes, error } = await supabase
            .from('aprendizagens_essenciais')
            .select('id, codigo, titulo, unidade_tematica, habilidade_bncc, escopo_resumido, aulas_material, prioridade_saeb')
            .eq('ano', ano)
            .eq('bimestre', bimestre)
            .order('codigo', { ascending: true });
        
        if (error) {
            console.error('❌ Erro ao buscar AEs:', error);
            container.innerHTML = '<p style="color: #dc3545; text-align: center;">Erro ao carregar AEs: ' + error.message + '</p>';
            return;
        }
        
        if (!aes || aes.length === 0) {
            container.innerHTML = '<p style="color: #888; text-align: center;">Nenhuma AE encontrada para este ano/bimestre.</p>';
            return;
        }
        
        // Agrupa por unidade temática
        const agrupadas = {};
        aes.forEach(ae => {
            const tema = ae.unidade_tematica || 'Outros';
            if (!agrupadas[tema]) agrupadas[tema] = [];
            agrupadas[tema].push(ae);
        });
        
        // Monta o HTML
        let html = '';
        let contador = 0;
        
        Object.keys(agrupadas).sort().forEach(tema => {
            html += `<div style="margin-bottom: 16px;">`;
            html += `<h4 style="color: #4f46e5; margin: 0 0 8px 0; font-size: 14px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px;">📚 ${tema}</h4>`;
            
            agrupadas[tema].forEach(ae => {
                contador++;
                const prioridade = ae.prioridade_saeb ? ` <span style="background: ${ae.prioridade_saeb === 'alta' ? '#fee2e2' : ae.prioridade_saeb === 'media' ? '#fef3c7' : '#d1fae5'}; color: ${ae.prioridade_saeb === 'alta' ? '#991b1b' : ae.prioridade_saeb === 'media' ? '#92400e' : '#065f46'}; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold;">${ae.prioridade_saeb.toUpperCase()}</span>` : '';
                
                html += `
                <label style="display: block; background: #f9fafb; padding: 10px; border-radius: 6px; margin-bottom: 6px; cursor: pointer; border: 1px solid #e5e7eb;">
                    <div style="display: flex; align-items: flex-start; gap: 10px;">
                        <input type="checkbox" class="ae-checkbox" value="${ae.id}" data-codigo="${ae.codigo}" style="margin-top: 3px; width: 18px; height: 18px;">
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
        console.log(`✅ ${contador} AEs carregadas para ${ano}º ano - ${bimestre}º bimestre`);
        
    } catch (e) {
        console.error('❌ Erro crítico:', e);
        container.innerHTML = '<p style="color: #dc3545; text-align: center;">Falha de conexão.</p>';
    }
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