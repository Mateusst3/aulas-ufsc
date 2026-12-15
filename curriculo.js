// Currículo 2011/1 de Sistemas de Informação (curso 238, UFSC): vale para quem ingressou de 2011/1 a 2026/2.
// Fontes: https://sin.ufsc.br/curriculo/ e relatório do CAGR (curriculoCurso?curso=238&curriculo=20111).
// eq   = códigos equivalentes ou que dispensam a disciplina (contam como a mesma, inclusive na busca de turmas)
// conta = equivalentes do relatório do CAGR ofertadas a outros cursos: aprovação nelas conta como a disciplina
//         concluída (ex.: ao importar o histórico), mas as turmas delas não são sugeridas
// pre  = pré-requisitos: todos precisam estar concluídos; um item em lista ['A', 'B'] significa "A ou B"
// aviso = observação exibida no cartão

const CURSO = { codigo: 238, nome: 'Sistemas de Informação', campus: 'FLO', optativasHA: 288, complementaresHA: 360, curriculo: '2011/1', minAulas: 10, maxAulas: 26 }; // min/max de aulas semanais do relatório do CAGR

const OBRIGATORIAS = [
  // 1ª fase
  { c: 'CAD5240', n: 'Aspectos Comportamentais do Empreendedor', f: 1, ha: 36 },
  { c: 'EGC5015', n: 'Teoria Geral de Sistemas', f: 1, ha: 72, conta: ['INE5604'] },
  { c: 'INE5601', n: 'Fundamentos Matemáticos da Informática', f: 1, ha: 72, conta: ['INE5403'] },
  { c: 'INE5602', n: 'Introdução à Informática', f: 1, ha: 72 },
  { c: 'INE5603', n: 'Introdução à Programação Orientada a Objetos', f: 1, ha: 108, conta: ['INE5382', 'INE5402'] },
  // 2ª fase
  { c: 'CAD5103', n: 'Administração I', f: 2, ha: 72, conta: ['CAD7001'] },
  { c: 'EGC5036', n: 'Marketing Pessoal e Empreendedorismo', f: 2, ha: 36, conta: ['CAD5146'] },
  { c: 'INE5605', n: 'Desenvolvimento de Sistemas Orientados a Objetos I', f: 2, ha: 108, conta: ['INE5383', 'INE5404'], pre: ['INE5603'] },
  { c: 'INE5606', n: 'Probabilidade e Estatística', f: 2, ha: 72, conta: ['INE5111', 'INE5405'], pre: ['INE5601'] },
  { c: 'INE5607', n: 'Organização e Arquitetura de Computadores', f: 2, ha: 72, conta: ['INE5411'], pre: ['INE5602', 'INE5603'] },
  // 3ª fase
  { c: 'EGC5009', n: 'Geração de Idéias e Criatividade em Informática', f: 3, ha: 54, conta: ['INE5610'] },
  { c: 'EPS7076', n: 'Gestão Econômica e de Investimentos', f: 3, ha: 54, eq: ['EPS5211'],
    aviso: 'Substituiu EPS5211 (Programação Econômica e Financeira). Quem foi aprovado em EPS5211 até 2025/2 está dispensado.' },
  { c: 'INE5609', n: 'Estruturas de Dados', f: 3, ha: 108, conta: ['INE5384', 'INE5408'], pre: ['INE5605'] },
  { c: 'INE5649', n: 'Técnicas Estatísticas de Predição', f: 3, ha: 72, conta: ['INE5618'], pre: ['INE5606'] },
  { c: 'INE5646', n: 'Programação para Web', f: 3, ha: 72, pre: ['INE5605'], eq: ['INE5626'] },
  // 4ª fase
  { c: 'INE5608', n: 'Análise e Projeto de Sistemas', f: 4, ha: 72, conta: ['INE5417'], pre: ['INE5609'] },
  { c: 'INE5611', n: 'Sistemas Operacionais', f: 4, ha: 72, pre: ['INE5607', 'INE5609'] },
  { c: 'INE5613', n: 'Bancos de Dados I', f: 4, ha: 72, conta: ['INE5423'], pre: ['INE5609'] },
  { c: 'INE5659', n: 'Gestão Estratégica de Tecnologias, Informação e Comunicação', f: 4, ha: 72, eq: ['INE5655', 'EPS5216'] },
  { c: 'INE5670', n: 'Desenvolvimento de Sistemas Móveis e Embarcados', f: 4, ha: 72, pre: ['INE5646'], eq: ['INE5612'] },
  // 5ª fase
  { c: 'INE5614', n: 'Engenharia de Software', f: 5, ha: 72, conta: ['INE5419'], pre: ['INE5608'] },
  { c: 'INE5615', n: 'Redes de Computadores', f: 5, ha: 72, pre: ['INE5611'] },
  { c: 'INE5616', n: 'Bancos de Dados II', f: 5, ha: 72, conta: ['INE5432'], pre: ['INE5613'] },
  { c: 'INE5645', n: 'Programação Paralela e Distribuída', f: 5, ha: 72, pre: ['INE5611'] },
  { c: 'INE5681', n: 'Modelagem e Automação de Processos de Negócios', f: 5, ha: 72, pre: ['INE5608'] },
  // 6ª fase
  { c: 'INE5600', n: 'Bancos de Dados III', f: 6, ha: 36, conta: ['INE5623'], pre: ['INE5616'] },
  { c: 'INE5619', n: 'Administração e Gerência de Redes de Computadores', f: 6, ha: 72, pre: ['INE5615'] },
  { c: 'INE5621', n: 'Informática e Sociedade', f: 6, ha: 36, conta: ['INE5428'] },
  { c: 'INE5622', n: 'Introdução a Compiladores', f: 6, ha: 72, pre: ['INE5609'] },
  { c: 'INE5624', n: 'Engenharia de Usabilidade', f: 6, ha: 72, pre: ['INE5670', 'INE5614'] },
  { c: 'INE5625', n: 'Computação Distribuída', f: 6, ha: 72, pre: ['INE5615', 'INE5645'] },
  // 7ª fase
  { c: 'INE5617', n: 'Gerência de Projetos', f: 7, ha: 72, conta: ['INE5427'], pre: ['INE5614'] },
  { c: 'INE5633', n: 'Sistemas Inteligentes', f: 7, ha: 72, pre: ['INE5670'] },
  { c: 'INE5638', n: 'Introdução a Projetos', f: 7, ha: 18, conta: ['INE5453'], pre: ['INE5614'] },
  { c: 'INE5664', n: 'Aprendizado de Máquina', f: 7, ha: 72, pre: ['INE5606'], eq: ['INE5644'],
    aviso: 'Obrigatória desde 2024/2 no lugar de INE5644 (Data Mining), que saiu do currículo. Quem foi aprovado em Data Mining até 2024/1 está dispensado.' },
  { c: 'INE5680', n: 'Segurança da Informação e de Redes', f: 7, ha: 72, conta: ['INE5429'], pre: ['INE5615', 'INE5645'] },
  // 8ª fase
  { c: 'EGC5010', n: 'Plano de Negócios em Informática', f: 8, ha: 36, conta: ['INE5629'], pre: ['CAD5103', 'CAD5240'] },
  { c: 'INE5631', n: 'Projetos I', f: 8, ha: 144, pre: ['INE5617', 'INE5638'] },
  { c: 'INE5687', n: 'Projeto em Ciência de Dados', f: 8, ha: 72, pre: ['INE5606', 'INE5613', 'INE5664'], eq: ['INE5643'],
    aviso: 'Obrigatória desde 2025/1 no lugar de INE5643 (Data Warehouse). Quem foi aprovado em Data Warehouse até 2024/2 está dispensado. Não aparece nos fluxogramas antigos.' },
  // 9ª fase
  { c: 'INE5660', n: 'Projetos II', f: 9, ha: 234, pre: ['INE5631'], eq: ['INE5632'] },
];

// Espaços de optativa do fluxograma (somam as 288 h/a exigidas; a divisão em 5 é só ilustrativa).
const VAGAS_OPTATIVAS = [
  { c: 'OPT1', n: 'Optativa I', f: 7, ha: 72 },
  { c: 'OPT2', n: 'Optativa II', f: 8, ha: 72 },
  { c: 'OPT3', n: 'Optativa III', f: 8, ha: 36 },
  { c: 'OPT4', n: 'Optativa IV', f: 9, ha: 72 },
  { c: 'OPT5', n: 'Optativa V', f: 9, ha: 36 },
];

// Rol de optativas do currículo (com pré-requisitos oficiais).
const OPTATIVAS = [
  { c: 'ANT7003', n: 'Relações Inter-étnicas', ha: 72 },
  { c: 'CAD5106', n: 'Teoria Geral da Administração', ha: 72, pre: ['CAD5103'] },
  { c: 'CAD5213', n: 'Organização, Sistemas e Métodos', ha: 72, pre: ['CAD5103'] },
  { c: 'CAD5241', n: 'Recursos Humanos em Informática', ha: 72 },
  { c: 'CAD8051', n: 'Direitos Humanos nas Organizações', ha: 36 },
  { c: 'DAS5316', n: 'Integração de Sistemas Corporativos', ha: 72, pre: ['INE5625'] },
  { c: 'EGC5000', n: 'Inteligência Artificial Generativa: uso, aplicações e implicações', ha: 72 },
  { c: 'EGC5001', n: 'Fundamentos de Gestão do Conhecimento', ha: 72 },
  { c: 'EGC5003', n: 'Fundamentos de Engenharia do Conhecimento', ha: 72 },
  { c: 'EGC5008', n: 'Qualidade da Informação', ha: 72 },
  { c: 'EGC5011', n: 'Web Semântica, Ontologias e Sistemas de Informação', ha: 72, pre: [['INE5611', 'INE5670']] },
  { c: 'EGC5016', n: 'Planejamento de Sistemas de Informação e Conhecimento', ha: 36 },
  { c: 'EGC5017', n: 'Comércio Eletrônico', ha: 72, pre: ['INE5625'] },
  { c: 'EGC5018', n: 'Introdução a Gestão da Inovação', ha: 72 },
  { c: 'EGC5028', n: 'Habitats de Inovação', ha: 72 },
  { c: 'EGC5029', n: 'Gestão da Sustentabilidade', ha: 36 },
  { c: 'EGC5038', n: 'Governança da Informação e Conhecimento', ha: 72, pre: ['EGC5015'] },
  { c: 'EPS7052', n: 'Tópicos Especiais em Engenharia Organizacional', ha: 54 },
  { c: 'INE5376', n: 'Tópicos Especiais em Software Aplicativo I', ha: 36, pre: ['INE5608'] },
  { c: 'INE5413', n: 'Grafos', ha: 72, pre: ['INE5601', 'INE5609'] },
  { c: 'INE5451', n: 'Tópicos Especiais em Algoritmos I', ha: 72, pre: ['INE5601', 'INE5609'] },
  { c: 'INE5452', n: 'Tópicos Especiais em Algoritmos II', ha: 72, pre: ['INE5601', 'INE5609'] },
  { c: 'INE5454', n: 'Tópicos Especiais em Gerência de Dados', ha: 72, pre: ['INE5613'] },
  { c: 'INE5455', n: 'Testes de Software', ha: 72, pre: ['INE5608'] },
  { c: 'INE5458', n: 'Tecnologias Blockchain e Criptomoedas', ha: 72 },
  { c: 'INE5628', n: 'Sistemas Multiagentes', ha: 72, pre: ['INE5625'] },
  { c: 'INE5636', n: 'Paradigmas de Programação', ha: 72, pre: ['INE5609'] },
  { c: 'INE5639', n: 'Sistemas Multimídia', ha: 72, pre: ['INE5615'] },
  { c: 'INE5640', n: 'Computação Móvel', ha: 72, pre: ['INE5625'] },
  { c: 'INE5642', n: 'Gerência de Redes de Telecomunicações', ha: 72, pre: ['INE5619'] },
  { c: 'INE5648', n: 'Gerenciamento do Relacionamento com o Cliente', ha: 36 },
  { c: 'INE5653', n: 'Introdução à Internacionalização e Localização de Software', ha: 36, pre: ['INE5614'] },
  { c: 'INE5656', n: 'Introdução à Lógica Simbólica', ha: 36 },
  { c: 'INE5657', n: 'Tecnologia da Informação e Governança', ha: 72, pre: ['INE5617'] },
  { c: 'INE5658', n: 'Lógica Simbólica II', ha: 36, pre: ['INE5656'] },
  { c: 'INE5661', n: 'Tópicos Avançados em Sistemas de Informação I', ha: 36 },
  { c: 'INE5662', n: 'Tópicos Avançados em Sistemas de Informação II', ha: 72 },
  { c: 'INE5682', n: 'Desenvolvimento Orientado a', ha: 180, pre: ['INE5608'] },
  { c: 'INE5683', n: 'Introdução à Pesquisa Operacional', ha: 72, pre: ['INE5601', 'INE5609'] },
  { c: 'INE5684', n: 'Tópicos Especiais em Modelagem Estatística', ha: 72, pre: ['INE5606'] },
  { c: 'INE5685', n: 'Teoria dos Conjuntos', ha: 72 },
  { c: 'INE5686', n: 'Metodologia Científica', ha: 54 },
  { c: 'LSB7244', n: 'Língua Brasileira de Sinais - Libras I', ha: 72 },
  { c: 'PSI5910', n: 'Temas em Psicologia: Orientação e Planejamento de Carreira', ha: 36 },
  { c: 'PSI7002', n: 'Psicologia Organizacional', ha: 72 },
];

// Não entram como sugestão de optativa mesmo tendo turma do curso.
const IGNORAR = ['INE5671', 'INE5672', 'INE5678', 'INE5651', 'INE5652', 'INE5673', 'INE5674', 'INE5675', 'INE5676', 'INE5677'];
