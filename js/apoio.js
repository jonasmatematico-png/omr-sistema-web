// ========================================================================
// 📚 MÓDULO APOIO PEDAGÓGICO
// ========================================================================
console.log('📚 [APOIO] Módulo de Apoio Pedagógico carregado!');

const APOIO_STATUS = {
    EM_APOIO: 'em_apoio',
    EM_EVOLUCAO: 'em_evolucao',
    RECUPERADO: 'recuperado'
};

const APOIO_CORES = {
    em_apoio: '#ef4444',       // Vermelho
    em_evolucao: '#f59e0b',    // Amarelo
    recuperado: '#10b981'      // Verde
};

// 🔍 Carregar lista de alunos em apoio
async function carregarAlunosApoio() {
    console.log('🔍 [APOIO] Carregando alunos em apoio...');
    const professorId = getUsuarioLogadoId();
    if (!professorId) return;

    const { data, error } = await supabase
        .from('apoio_pedagogico')
        .select('*')
        .eq('professor_id', professorId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('❌ [APOIO] Erro ao buscar:', error);
        return;
    }

    console.log(`✅ [APOIO] ${data.length} alunos em apoio encontrados.`);
    renderizarListaApoio(data);
}

// 🎨 Renderizar a lista na tela
function renderizarListaApoio(alunos) {
    const container = document.getElementById('listaApoioContainer');
    if (!container) return;

    if (alunos.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#6b7280; padding:20px;">Nenhum aluno em apoio pedagógico no momento.</p>';
        return;
    }

    container.innerHTML = alunos.map(aluno => `
        <div style="border-left: 4px solid ${APOIO_CORES[aluno.status] || '#ccc'}; padding: 12px; margin-bottom: 10px; background: #f9fafb; border-radius: 6px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>Aluno ID: ${aluno.aluno_id.substring(0, 8)}...</strong>
                <span style="background:${APOIO_CORES[aluno.status]}; color:white; padding:2px 8px; border-radius:4px; font-size:11px; text-transform:uppercase;">
                    ${aluno.status.replace('_', ' ')}
                </span>
            </div>
            <div style="font-size:12px; color:#6b7280; margin-top:4px;">
                Turma: ${aluno.turma_id} | Progresso: ${aluno.progresso}% | Início: ${new Date(aluno.data_inicio).toLocaleDateString('pt-BR')}
            </div>
        </div>
    `).join('');
}

// ➕ Adicionar novo aluno em apoio (será expandido depois)
async function adicionarAlunoApoio(dados) {
    const professorId = getUsuarioLogadoId();
    const registro = { ...dados, professor_id: professorId };

    const { data, error } = await supabase
        .from('apoio_pedagogico')
        .insert([registro])
        .select();

    if (error) {
        console.error('❌ [APOIO] Erro ao adicionar:', error);
        toast('Erro ao adicionar aluno em apoio', 'error');
        return false;
    }

    toast('✅ Aluno adicionado ao Apoio Pedagógico!', 'success');
    carregarAlunosApoio(); // Recarrega a lista
    return true;
}