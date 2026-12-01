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
    const serie = document.getElementById('selAnoPlanejamento').value;
    const bimestre = document.getElementById('selBimestrePlanejamento').value;
    const lista = document.getElementById('listaAEsPlanejamento');

    if (!serie || !bimestre) return;

    lista.innerHTML = '<p style="text-align:center; color:#008080;">⏳ Buscando Aprendizagens Essenciais...</p>';

    try {
        // Busca na tabela aprendizagens_essenciais
        // ⚠️ ATENÇÃO: Se as colunas no seu banco tiverem nomes diferentes, me avise!
        const { data, error } = await supabase
            .from('aprendizagens_essenciais')
            .select('*')
            .eq('ano', serie)      // ou 'serie', dependendo de como você criou
            .eq('bimestre', bimestre);

        if (error) throw error;

        if (data && data.length > 0) {
            lista.innerHTML = data.map(ae => `
                <div style="background: #f9f9f9; padding: 10px; margin-bottom: 8px; border-radius: 6px; border-left: 4px solid #008080; display: flex; align-items: flex-start; gap: 10px;">
                    <input type="checkbox" id="ae-${ae.id}" value="${ae.id}" style="margin-top: 4px; transform: scale(1.2);">
                    <div style="flex: 1;">
                        <strong style="color: #008080; font-size: 13px;">${ae.codigo || ae.habilidade || 'AE'}</strong>
                        <p style="margin: 4px 0 0 0; font-size: 14px; color: #333;">${ae.descricao || ae.texto || 'Sem descrição'}</p>
                    </div>
                </div>
            `).join('');
            console.log(`✅ ${data.length} AEs carregadas para ${serie}º ano - ${bimestre}º bimestre!`);
        } else {
            lista.innerHTML = '<p style="text-align:center; color:#888;">Nenhuma AE encontrada para esta série e bimestre.</p>';
        }
    } catch (e) {
        console.error('❌ Erro ao carregar AEs:', e);
        lista.innerHTML = '<p style="text-align:center; color:red;">Erro ao carregar. Verifique o console (F12).</p>';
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