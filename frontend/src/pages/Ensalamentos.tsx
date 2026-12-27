
import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../service/api';

interface PeriodoLetivo {
  id: number;
  nome: string;
  tipo: string;
  dataInicio: string;
  dataFim: string;
  ativo: boolean;
}

interface Ensalamento {
  reservaId: number;
  periodo: string;
  disciplina: string;
  professor: string;
  coordenador: string;
  curso: string;
  turma: string | null;
  grupo: string | null;
  sala: string;
  campus: string;
  quantidadeAlunos: number;
  capacidadeSala: number;
  interdisciplinar: boolean;
  cursoVinculado: string | null;
  diaDaSemana: string;
  horarioInicio: string;
  horarioFim: string;
  status: string;
}

interface jsPDFComTabela extends jsPDF {
  lastAutoTable: {
    finalY: number;
  };
}

const DIAS_DA_SEMANA: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo'
};

const ORDEM_DIAS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY'
];

export const Ensalamentos = () => {
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [periodoSelecionado, setPeriodoSelecionado] = useState('');
  const [ensalamentos, setEnsalamentos] = useState<Ensalamento[]>([]);
  const [cursoSelecionado, setCursoSelecionado] = useState('TODOS');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const [abaSelecionada, setAbaSelecionada] =
    useState<'atual' | 'historico'>('atual');

  // Identificar os cursos presentes nos ensalamentos consultados.
  const cursos = Array.from(
    new Set(
      ensalamentos
        .map(item => item.curso?.trim())
        .filter((curso): curso is string => Boolean(curso))
    )
  ).sort();

  // Aplicar o filtro de curso à tabela e ao PDF.
  const ensalamentosFiltrados = cursoSelecionado === 'TODOS'
    ? ensalamentos
    : ensalamentos.filter(
        item => item.curso?.trim() === cursoSelecionado
      );

  // Carregar períodos de acordo com a aba selecionada.
  useEffect(() => {
    const carregarPeriodos = async () => {
      try {
        setErro('');
        setPeriodoSelecionado('');
        setEnsalamentos([]);
        setCursoSelecionado('TODOS');

        setCarregando(true);

        const endpoint = abaSelecionada === 'atual'
          ? '/periodos-letivos/ativos'
          : '/periodos-letivos/historico';

        const response = await api.get(endpoint);

        setPeriodos(response.data);
      } catch (error) {
        console.error('Erro ao carregar períodos:', error);
        setErro('Não foi possível carregar os períodos letivos.');
        setPeriodos([]);
      } finally {
        setCarregando(false);
      }
    };

    carregarPeriodos();
  }, [abaSelecionada]);

  const consultarEnsalamentos = async (periodoId: string) => {
    setPeriodoSelecionado(periodoId);
    setEnsalamentos([]);
    setCursoSelecionado('TODOS');
    setErro('');

    if (!periodoId) return;

    try {
      setCarregando(true);

      const response = await api.get(
        `/reservas/ensalamentos/periodo/${periodoId}`
      );

      setEnsalamentos(response.data);
    } catch (error) {
      console.error('Erro ao consultar ensalamentos:', error);

      if (isAxiosError(error) && error.response) {
        setErro(
          typeof error.response.data === 'string'
            ? error.response.data
            : 'Não foi possível consultar os ensalamentos.'
        );
      } else {
        setErro('Não foi possível consultar os ensalamentos.');
      }
    } finally {
      setCarregando(false);
    }
  };

  const gerarPDF = () => {
    if (ensalamentosFiltrados.length === 0) {
      alert('Não existem ensalamentos para exportar.');
      return;
    }

    const periodo = periodos.find(
      p => String(p.id) === periodoSelecionado
    );

    const documento = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    // Cabeçalho do relatório.
    documento.setFontSize(16);
    documento.setFont('helvetica', 'bold');
    documento.text('Relatório de Ensalamento', 14, 15);

    documento.setFontSize(10);
    documento.setFont('helvetica', 'normal');

    documento.text(`Período: ${periodo?.nome || ''}`, 14, 23);

    documento.text(
      `Data de início: ${periodo?.dataInicio || ''} | Data de término: ${periodo?.dataFim || ''}`,
      14,
      29
    );

    documento.text(
      `Total de reservas aprovadas: ${ensalamentosFiltrados.length}`,
      14,
      35
    );

    let posicaoY = 43;

    // Agrupar reservas por curso.
    const cursosAgrupados = new Map<string, Ensalamento[]>();

    ensalamentosFiltrados.forEach(item => {
      const curso = item.curso?.trim() || 'Curso não informado';

      if (!cursosAgrupados.has(curso)) {
        cursosAgrupados.set(curso, []);
      }

      cursosAgrupados.get(curso)!.push(item);
    });

    // Percorrer cada curso.
    cursosAgrupados.forEach((reservasCurso, curso) => {
      if (posicaoY > 175) {
        documento.addPage();
        posicaoY = 20;
      }

      documento.setFontSize(13);
      documento.setFont('helvetica', 'bold');
      documento.text(`Curso: ${curso}`, 14, posicaoY);

      posicaoY += 8;

      // Agrupar reservas por turma e grupo.
      const turmasAgrupadas = new Map<string, Ensalamento[]>();

      reservasCurso.forEach(item => {
        const turma = item.turma?.trim() || 'Turma não informada';
        const grupo = item.grupo?.trim() || 'Grupo não informado';

        const identificacao = `${turma} - ${grupo}`;

        if (!turmasAgrupadas.has(identificacao)) {
          turmasAgrupadas.set(identificacao, []);
        }

        turmasAgrupadas.get(identificacao)!.push(item);
      });

      // Percorrer cada turma.
      turmasAgrupadas.forEach((reservasTurma, turma) => {
        if (posicaoY > 165) {
          documento.addPage();
          posicaoY = 20;
        }

        documento.setFontSize(10);
        documento.setFont('helvetica', 'bold');
        documento.text(`Turma: ${turma}`, 14, posicaoY);

        posicaoY += 4;

        // Ordenar reservas por dia da semana e horário.
        const reservasOrdenadas = [...reservasTurma].sort((a, b) => {
          const diferencaDia =
            ORDEM_DIAS.indexOf(a.diaDaSemana) -
            ORDEM_DIAS.indexOf(b.diaDaSemana);

          if (diferencaDia !== 0) {
            return diferencaDia;
          }

          return a.horarioInicio.localeCompare(b.horarioInicio);
        });

        autoTable(documento, {
          startY: posicaoY,
          head: [[
            'Dia',
            'Horário',
            'Disciplina',
            'Professor',
            'Sala',
            'Campus',
            'Alunos'
          ]],
          body: reservasOrdenadas.map(item => [
            DIAS_DA_SEMANA[item.diaDaSemana] || item.diaDaSemana,
            `${item.horarioInicio.slice(0, 5)} - ${item.horarioFim.slice(0, 5)}`,
            item.disciplina,
            item.professor,
            item.sala,
            item.campus,
            String(item.quantidadeAlunos)
          ]),
          styles: {
            fontSize: 8,
            cellPadding: 2
          },
          headStyles: {
            fillColor: [0, 78, 100]
          },
          theme: 'grid'
        });

        posicaoY = (documento as jsPDFComTabela).lastAutoTable.finalY + 10;
      });
    });

    // Nome do arquivo.
    const nomeArquivo = (periodo?.nome || 'periodo')
      .replace(/[^a-zA-Z0-9]/g, '_');

    const nomeCurso = cursoSelecionado === 'TODOS'
      ? 'Todos_Cursos'
      : cursoSelecionado.replace(/[^a-zA-Z0-9]/g, '_');

    const tipoRelatorio = abaSelecionada === 'historico'
      ? 'Historico'
      : 'Atual';

    documento.save(
      `Ensalamento_${tipoRelatorio}_${nomeArquivo}_${nomeCurso}.pdf`
    );
  };

  return (
    <div className="tags-page">
      <div className="page-header">
        <h2>Consulta de Ensalamentos</h2>
        <p>
          Consulte as reservas aprovadas, visualize os ensalamentos
          e gere relatórios por período letivo.
        </p>
      </div>

      {/* Abas de consulta */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '1.5rem',
        flexWrap: 'wrap'
      }}>
        <button
          type="button"
          className={`btn ${abaSelecionada === 'atual' ? 'btn-success' : 'btn-secondary'}`}
          onClick={() => setAbaSelecionada('atual')}
        >
          Ensalamento Atual
        </button>

        <button
          type="button"
          className={`btn ${abaSelecionada === 'historico' ? 'btn-success' : 'btn-secondary'}`}
          onClick={() => setAbaSelecionada('historico')}
        >
          Histórico
        </button>
      </div>

      <div className="tag-add-panel" style={{ marginBottom: '2rem' }}>
        <div className="tags-section-title">
          {abaSelecionada === 'atual'
            ? 'Selecionar período em andamento'
            : 'Consultar períodos encerrados'}
        </div>

        <select
          className="form-input"
          value={periodoSelecionado}
          onChange={e => consultarEnsalamentos(e.target.value)}
          disabled={carregando}
        >
          <option value="">
            {abaSelecionada === 'atual'
              ? 'Selecione um período...'
              : 'Selecione um período encerrado...'}
          </option>

          {periodos.map(periodo => (
            <option key={periodo.id} value={periodo.id}>
              {periodo.nome}
            </option>
          ))}
        </select>

        {periodoSelecionado && !carregando && ensalamentos.length > 0 && (
          <>
            <div
              className="tags-section-title"
              style={{ marginTop: '1rem' }}
            >
              Filtrar por curso (opcional)
            </div>

            <select
              className="form-input"
              value={cursoSelecionado}
              onChange={e => setCursoSelecionado(e.target.value)}
            >
              <option value="TODOS">Todos os cursos</option>

              {cursos.map(curso => (
                <option key={curso} value={curso}>
                  {curso}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {erro && (
        <div className="empty-state">
          <p>{erro}</p>
        </div>
      )}

      {carregando && (
        <div className="empty-state">
          <p>Carregando ensalamentos...</p>
        </div>
      )}

      {!carregando && periodoSelecionado && !erro && (
        <div className="tag-list-panel">
          <div
            className="tag-list-header"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <h3>
              Reservas Aprovadas ({ensalamentosFiltrados.length})
            </h3>

            <button
              className="btn btn-success"
              onClick={gerarPDF}
              disabled={ensalamentosFiltrados.length === 0}
            >
              Exportar PDF
            </button>
          </div>

          {ensalamentosFiltrados.length === 0 ? (
            <div className="empty-state">
              <p>
                {cursoSelecionado === 'TODOS'
                  ? 'Nenhuma reserva aprovada encontrada para este período.'
                  : 'Nenhuma reserva aprovada encontrada para o curso selecionado.'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', padding: '1rem' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '850px'
              }}>
                <thead>
                  <tr>
                    {[
                      'Dia',
                      'Horário',
                      'Disciplina',
                      'Professor',
                      'Turma',
                      'Sala',
                      'Campus',
                      'Alunos'
                    ].map(coluna => (
                      <th
                        key={coluna}
                        style={{
                          padding: '12px',
                          textAlign: 'left',
                          borderBottom: '2px solid #ddd'
                        }}
                      >
                        {coluna}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {ensalamentosFiltrados.map((item: Ensalamento) => (
                    <tr key={item.reservaId}>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        {DIAS_DA_SEMANA[item.diaDaSemana] || item.diaDaSemana}
                      </td>

                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        {item.horarioInicio.slice(0, 5)} - {item.horarioFim.slice(0, 5)}
                      </td>

                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        {item.disciplina}
                      </td>

      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
        {item.professor}
      </td>

      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
        {item.turma || '—'}
      </td>

      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
        {item.sala}
      </td>

      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
        {item.campus}
      </td>

      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
        {item.quantidadeAlunos}
      </td>
    </tr>
  ))}
</tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!periodoSelecionado && !erro && !carregando && (
        <div className="empty-state">
          <p>
            {abaSelecionada === 'atual'
              ? 'Selecione um período em andamento para consultar o ensalamento.'
              : 'Selecione um período encerrado para consultar o histórico.'}
          </p>
        </div>
      )}

      {!carregando && periodos.length === 0 && !erro && (
        <div className="empty-state">
          <p>
            {abaSelecionada === 'atual'
              ? 'Não existem períodos em andamento.'
              : 'Ainda não existem períodos encerrados no histórico.'}
          </p>
        </div>
      )}
    </div>
  );
};
