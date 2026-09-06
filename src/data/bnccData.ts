import { BNCCItem, BNCCRight } from '../types';

export const BNCC_RIGHTS: BNCCRight[] = [
  {
    id: 'conviver',
    name: 'Conviver',
    description: 'Conviver com outras crianças e adultos, em pequenos e grandes grupos, utilizando diferentes linguagens, ampliando o conhecimento de si e do outro, o respeito em relação à cultura e às diferenças entre as pessoas.',
    color: 'emerald',
    iconName: 'Users'
  },
  {
    id: 'brincar',
    name: 'Brincar',
    description: 'Brincar cotidianamente de diversas formas, em diferentes espaços e tempos, com diferentes parceiros (crianças e adultos), ampliando e diversificando seu acesso a produções culturais, seus conhecimentos, sua imaginação, sua criatividade, suas experiências emocionais, corporais, sensoriais, expressivas, cognitivas, sociais e relacionais.',
    color: 'amber',
    iconName: 'Smile'
  },
  {
    id: 'participar',
    name: 'Participar',
    description: 'Participar ativamente, com adultos e outras crianças, tanto do planejamento da gestão da escola e das atividades propostas pelo educador quanto da realização das atividades da vida cotidiana, tais como a escolha das brincadeiras, dos materiais e dos ambientes, desenvolvendo diferentes linguagens e elaborando autoavaliações.',
    color: 'sky',
    iconName: 'HandMetal'
  },
  {
    id: 'explorar',
    name: 'Explorar',
    description: 'Explorar movimentos, gestos, sons, formas, texturas, cores, palavras, emoções, transformações, relacionamentos, histórias, objetos, elementos da natureza, na escola e fora dela, ampliando seus saberes sobre a cultura, em suas diversas modalidades: as artes, a escrita, a ciência e a tecnologia.',
    color: 'indigo',
    iconName: 'Compass'
  },
  {
    id: 'expressar',
    name: 'Expressar',
    description: 'Expressar, como sujeito dialógico, criativo e sensível, suas necessidades, emoções, sentimentos, dúvidas, hipóteses, descobertas, opiniões, questionamentos, por meio de diferentes linguagens.',
    color: 'pink',
    iconName: 'MessageCircle'
  },
  {
    id: 'conhecer-se',
    name: 'Conhecer-se',
    description: 'Conhecer-se e construir sua identidade pessoal, social e cultural, constituindo uma imagem positiva de si e de seus grupos de pertencimento, nas diversas experiências de cuidados, interações, brincadeiras e linguagens vivenciadas na instituição escolar e em seu contexto familiar e comunitário.',
    color: 'purple',
    iconName: 'Heart'
  }
];

export const BNCC_DATA: BNCCItem[] = [
  // =========================================================================
  // GRUPO 1 — BEBÊS (0 a 1 ano e 6 meses) — EI01 (29 Objetivos)
  // =========================================================================

  // --- O eu, o outro e o nós (EO) - EI01 ---
  {
    id: 'EI01EO01',
    code: 'EI01EO01',
    description: 'Perceber que suas ações têm efeitos nas outras pessoas e nos objetos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['efeito', 'ação', 'reação', 'causa', 'objeto', 'interação', 'percepção', 'outros', 'brinquedo', 'resposta'],
    relatedRights: ['Conviver', 'Explorar', 'Conhecer-se']
  },
  {
    id: 'EI01EO02',
    code: 'EI01EO02',
    description: 'Perceber as possibilidades e os limites de seu corpo nas brincadeiras e interações das quais participa.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['corpo', 'limites', 'possibilidades', 'brincadeira', 'interação', 'movimento', 'sensação', 'autonomia'],
    relatedRights: ['Brincar', 'Conhecer-se', 'Explorar']
  },
  {
    id: 'EI01EO03',
    code: 'EI01EO03',
    description: 'Interagir com crianças da mesma faixa etária e adultos ao explorar espaços, materiais, objetos, brinquedos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['interação', 'colegas', 'adultos', 'espaço', 'materiais', 'objetos', 'brinquedos', 'socialização', 'roda'],
    relatedRights: ['Conviver', 'Participar', 'Brincar']
  },
  {
    id: 'EI01EO04',
    code: 'EI01EO04',
    description: 'Comunicar necessidades, desejos e emoções, utilizando gestos, balbucios, palavras.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['comunicação', 'gestos', 'balbucio', 'fala', 'desejo', 'emoção', 'choro', 'expressão', 'acolhida'],
    relatedRights: ['Expressar', 'Conhecer-se', 'Conviver']
  },
  {
    id: 'EI01EO05',
    code: 'EI01EO05',
    description: 'Reconhecer seu corpo e expressar suas sensações em momentos de alimentação, higiene, brincadeira e descanso.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['higiene', 'alimentação', 'lanche', 'descanso', 'sono', 'banho', 'fralda', 'corpo', 'sensações', 'rotina'],
    relatedRights: ['Conhecer-se', 'Participar']
  },
  {
    id: 'EI01EO06',
    code: 'EI01EO06',
    description: 'Interagir com outras crianças da mesma faixa etária e adultos, adaptando-se ao convívio social.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['convívio', 'adaptação', 'socialização', 'acolhimento', 'pares', 'grupo', 'rotina', 'escola'],
    relatedRights: ['Conviver', 'Participar']
  },

  // --- Corpo, gestos e movimentos (CG) - EI01 ---
  {
    id: 'EI01CG01',
    code: 'EI01CG01',
    description: 'Movimentar as partes do corpo para exprimir corporalmente emoções, necessidades e desejos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['movimento', 'corpo', 'expressão corporal', 'dança', 'gestos', 'emoções', 'engatinhar', 'alongamento'],
    relatedRights: ['Expressar', 'Brincar', 'Explorar']
  },
  {
    id: 'EI01CG02',
    code: 'EI01CG02',
    description: 'Experimentar as possibilidades corporais nas brincadeiras e interações em ambientes acolhedores e desafiantes.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['desafio motor', 'circuito', 'rolar', 'engatinhar', 'ficar em pé', 'obstáculos', 'tapete', 'parque', 'brincadeiras'],
    relatedRights: ['Brincar', 'Explorar']
  },
  {
    id: 'EI01CG03',
    code: 'EI01CG03',
    description: 'Imitar gestos e movimentos de outras crianças, adultos e animais.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['imitação', 'mímica', 'gestos', 'animais', 'música', 'cantiga', 'movimento', 'espelho'],
    relatedRights: ['Brincar', 'Conviver', 'Expressar']
  },
  {
    id: 'EI01CG04',
    code: 'EI01CG04',
    description: 'Participar do cuidado do seu corpo e da promoção do seu bem-estar.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['cuidado', 'bem-estar', 'higiene', 'lavar as mãos', 'autocuidado', 'saúde', 'troca'],
    relatedRights: ['Conhecer-se', 'Participar']
  },
  {
    id: 'EI01CG05',
    code: 'EI01CG05',
    description: 'Utilizar os movimentos de preensão, encaixe e lançamento, ampliando suas possibilidades de manuseio de diferentes materiais e objetos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['preensão', 'encaixe', 'lançamento', 'jogar', 'pegar', 'segurar', 'coordenação motora', 'blocos', 'cubos', 'bola'],
    relatedRights: ['Explorar', 'Brincar']
  },

  // --- Traços, sons, cores e formas (TS) - EI01 ---
  {
    id: 'EI01TS01',
    code: 'EI01TS01',
    description: 'Explorar sons produzidos com o próprio corpo e com objetos do ambiente.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['som', 'palmas', 'pés', 'chocalho', 'batucada', 'instrumentos', 'sons do corpo', 'música', 'auditivo'],
    relatedRights: ['Explorar', 'Brincar', 'Expressar']
  },
  {
    id: 'EI01TS02',
    code: 'EI01TS02',
    description: 'Traçar marcas gráficas, em diferentes suportes, usando instrumentos riscantes e tintas.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['marcas gráficas', 'tinta', 'pintura a dedo', 'giz', 'papel craft', 'riscar', 'desenho', 'artes'],
    relatedRights: ['Expressar', 'Explorar']
  },
  {
    id: 'EI01TS03',
    code: 'EI01TS03',
    description: 'Explorar diferentes fontes sonoras e materiais para acompanhar brincadeiras cantadas, canções, músicas e melodias.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['música', 'cantigas', 'canções', 'melodia', 'fontes sonoras', 'ritmo', 'instrumentos musicais', 'bandinha'],
    relatedRights: ['Brincar', 'Explorar', 'Expressar']
  },

  // --- Escuta, fala, pensamento e imaginação (EF) - EI01 ---
  {
    id: 'EI01EF01',
    code: 'EI01EF01',
    description: 'Reconhecer quando é chamado por seu nome e reconhecer os nomes de pessoas com quem convive.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['nome próprio', 'chamada', 'identidade', 'escuta', 'reconhecimento', 'acolhida', 'roda de conversa'],
    relatedRights: ['Conhecer-se', 'Conviver']
  },
  {
    id: 'EI01EF02',
    code: 'EI01EF02',
    description: 'Demonstrar interesse ao ouvir a leitura de poemas e a apresentação de músicas.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['poemas', 'músicas', 'leitura', 'atenção', 'escuta', 'cantiga', 'rima', 'apreciação'],
    relatedRights: ['Brincar', 'Explorar']
  },
  {
    id: 'EI01EF03',
    code: 'EI01EF03',
    description: 'Demonstrar interesse ao ouvir histórias lidas ou contadas, observando ilustrações e os movimentos de leitura do adulto-leitor (modo de segurar o portador e de virar as páginas).',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['histórias', 'contação de histórias', 'livros', 'ilustrações', 'folhear', 'leitura compartilhada', 'atenção'],
    relatedRights: ['Explorar', 'Brincar', 'Participar']
  },
  {
    id: 'EI01EF04',
    code: 'EI01EF04',
    description: 'Reconhecer elementos das ilustrações de histórias, apontando-os, a pedido do adulto-leitor.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['ilustrações', 'apontar', 'imagens', 'personagens', 'livro', 'figuras', 'vocabulário'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI01EF05',
    code: 'EI01EF05',
    description: 'Imitar as variações de entonação e gestos realizados pelos adultos, ao ler histórias e ao cantar.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['entonação', 'gestos', 'imitação', 'canto', 'contação', 'expressão', 'voz', 'teatro'],
    relatedRights: ['Expressar', 'Brincar']
  },
  {
    id: 'EI01EF06',
    code: 'EI01EF06',
    description: 'Comunicar-se com outras pessoas usando movimentos, gestos, balbucios, fala e outras formas de expressão.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['comunicação', 'oralidade', 'balbucio', 'gestos', 'fala', 'expressão', 'interação', 'diálogo'],
    relatedRights: ['Expressar', 'Conviver']
  },
  {
    id: 'EI01EF07',
    code: 'EI01EF07',
    description: 'Conhecer e manipular diferentes portadores textuais (livros, revistas, gibis, cartazes, embalagens, etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['portadores textuais', 'livros', 'revistas', 'gibis', 'embalagens', 'manuseio', 'leitura', 'cantinho da leitura'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI01EF08',
    code: 'EI01EF08',
    description: 'Participar de situações de escuta de textos em diferentes gêneros textuais (poemas, fábulas, contos, receitas, quadrinhos, anúncios etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['gêneros textuais', 'poemas', 'fábulas', 'contos', 'escuta atenta', 'leitura em voz alta', 'roda de história'],
    relatedRights: ['Participar', 'Explorar']
  },
  {
    id: 'EI01EF09',
    code: 'EI01EF09',
    description: 'Conhecer e manipular diferentes instrumentos e suportes de escrita para desenhar, traçar letras e outros sinais gráficos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['instrumentos de escrita', 'lápis', 'giz', 'pincel', 'suportes', 'desenho', 'grafismos', 'garatujas'],
    relatedRights: ['Explorar', 'Expressar']
  },

  // --- Espaços, tempos, quantidades, relações e transformações (ET) - EI01 ---
  {
    id: 'EI01ET01',
    code: 'EI01ET01',
    description: 'Explorar e descobrir as propriedades de objetos e materiais (odor, cor, sabor, temperatura).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['sensorial', 'cheiro', 'cor', 'sabor', 'temperatura', 'textura', 'exploração', 'degustação', 'natureza'],
    relatedRights: ['Explorar', 'Conhecer-se']
  },
  {
    id: 'EI01ET02',
    code: 'EI01ET02',
    description: 'Explorar relações de causa e efeito (transbordar, tingir, misturar, mover e remover etc.) na interação com o mundo físico.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['causa e efeito', 'misturar', 'água', 'areia', 'tintas', 'transformação', 'físico', 'experiência'],
    relatedRights: ['Explorar', 'Brincar']
  },
  {
    id: 'EI01ET03',
    code: 'EI01ET03',
    description: 'Explorar o ambiente pela ação e observação, manipulando, experimentando e fazendo descobertas.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['descoberta', 'exploração ambiental', 'observação', 'natureza', 'curiosidade', 'manipulação', 'área externa'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI01ET04',
    code: 'EI01ET04',
    description: 'Manipular, experimentar, arrumar e explorar o espaço por meio de experiências de deslocamentos de si e dos objetos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['espaço', 'deslocamento', 'organização', 'arrumação', 'dentro e fora', 'esconder', 'achar', 'percurso'],
    relatedRights: ['Explorar', 'Brincar']
  },
  {
    id: 'EI01ET05',
    code: 'EI01ET05',
    description: 'Manipular materiais diversos e variados para comparar as diferenças e semelhanças entre eles.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['comparação', 'semelhanças', 'diferenças', 'tamanho', 'peso', 'textura', 'duro', 'mole', 'classificação'],
    relatedRights: ['Explorar']
  },
  {
    id: 'EI01ET06',
    code: 'EI01ET06',
    description: 'Vivenciar diferentes ritmos, velocidades e fluxos nas interações e brincadeiras (em danças, balanços, escorregadores etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Bebês (zero a 1 ano e 6 meses)',
    ageGroupCode: 'EI01',
    keywords: ['ritmo', 'velocidade', 'tempo', 'rápido', 'lento', 'balanço', 'escorregador', 'parque', 'brincadeira'],
    relatedRights: ['Brincar', 'Explorar']
  },

  // =========================================================================
  // GRUPO 2 — CRIANÇAS BEM PEQUENAS (1a7m a 3a11m) — EI02 (32 Objetivos)
  // =========================================================================

  // --- O eu, o outro e o nós (EO) - EI02 ---
  {
    id: 'EI02EO01',
    code: 'EI02EO01',
    description: 'Demonstrar atitudes de cuidado e solidariedade na interação com crianças e adultos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['cuidado', 'solidariedade', 'empatia', 'ajuda', 'amizade', 'carinho', 'acolhimento', 'convívio'],
    relatedRights: ['Conviver', 'Conhecer-se']
  },
  {
    id: 'EI02EO02',
    code: 'EI02EO02',
    description: 'Demonstrar imagem positiva de si e confiança em sua capacidade para enfrentar dificuldades e desafios.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['autoestima', 'autoimagem', 'confiança', 'autonomia', 'desafio', 'identidade', 'tentativa', 'superação'],
    relatedRights: ['Conhecer-se', 'Participar']
  },
  {
    id: 'EI02EO03',
    code: 'EI02EO03',
    description: 'Compartilhar os objetos e os espaços com crianças da mesma faixa etária e adultos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['compartilhar', 'dividir', 'brinquedos', 'espaços coletivos', 'vez de brincar', 'revezamento', 'socialização'],
    relatedRights: ['Conviver', 'Participar', 'Brincar']
  },
  {
    id: 'EI02EO04',
    code: 'EI02EO04',
    description: 'Comunicar-se com os colegas e os adultos, buscando compreendê-los e fazendo-se compreender.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['comunicação', 'diálogo', 'escuta', 'fala', 'expressão', 'compreensão', 'interação', 'roda de conversa'],
    relatedRights: ['Expressar', 'Conviver']
  },
  {
    id: 'EI02EO05',
    code: 'EI02EO05',
    description: 'Perceber que as pessoas têm características físicas diferentes, respeitando essas diferenças.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['diferenças', 'diversidade', 'respeito', 'corpo', 'cabelo', 'pele', 'identidade', 'autoimagem', 'espelho'],
    relatedRights: ['Conviver', 'Conhecer-se']
  },
  {
    id: 'EI02EO06',
    code: 'EI02EO06',
    description: 'Respeitar regras básicas de convívio social nas interações e brincadeiras.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['regras', 'combinados', 'convívio', 'limites', 'rotina', 'organização', 'fila', 'hora de guardar'],
    relatedRights: ['Conviver', 'Participar']
  },
  {
    id: 'EI02EO07',
    code: 'EI02EO07',
    description: 'Resolver conflitos nas interações e brincadeiras, com a orientação de um adulto.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['conflitos', 'mediação', 'diálogo', 'paciência', 'acordo', 'solução de problemas', 'reconciliação'],
    relatedRights: ['Conviver', 'Expressar']
  },

  // --- Corpo, gestos e movimentos (CG) - EI02 ---
  {
    id: 'EI02CG01',
    code: 'EI02CG01',
    description: 'Apropriar-se de gestos e movimentos de sua cultura no cuidado de si e nos jogos e brincadeiras.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['cultura', 'brincadeiras tradicionais', 'dança', 'jogos', 'autocuidado', 'movimento corporal', 'tradição'],
    relatedRights: ['Brincar', 'Conhecer-se']
  },
  {
    id: 'EI02CG02',
    code: 'EI02CG02',
    description: 'Deslocar seu corpo no espaço, orientando-se por noções como frente, atrás, no alto, embaixo, dentro, fora etc., ao se envolver em brincadeiras e atividades de diferentes naturezas.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['orientação espacial', 'frente', 'atrás', 'alto', 'baixo', 'dentro', 'fora', 'circuito motor', 'deslocamento', 'jogos'],
    relatedRights: ['Brincar', 'Explorar']
  },
  {
    id: 'EI02CG03',
    code: 'EI02CG03',
    description: 'Explorar formas de deslocamento no espaço (pular, saltar, dançar), combinando movimentos e seguindo orientações.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['pular', 'saltar', 'correr', 'dançar', 'escorregar', 'motricidade ampla', 'educação física', 'parque', 'música'],
    relatedRights: ['Brincar', 'Explorar', 'Expressar']
  },
  {
    id: 'EI02CG04',
    code: 'EI02CG04',
    description: 'Demonstrar progressiva independência no cuidado do seu corpo.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['autonomia', 'lavar as mãos', 'escovar os dentes', 'banheiro', 'calçar sapatos', 'vestir-se', 'higiene', 'lanche'],
    relatedRights: ['Conhecer-se', 'Participar']
  },
  {
    id: 'EI02CG05',
    code: 'EI02CG05',
    description: 'Desenvolver progressivamente as habilidades manuais, adquirindo controle para desenhar, pintar, rasgar, folhear, entre outros.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['coordenação motora fina', 'rasgar', 'recortar', 'pintar', 'desenhar', 'folhear', 'colar', 'massinha', 'modelagem'],
    relatedRights: ['Explorar', 'Expressar']
  },

  // --- Traços, sons, cores e formas (TS) - EI02 ---
  {
    id: 'EI02TS01',
    code: 'EI02TS01',
    description: 'Criar sons com o corpo, objetos e instrumentos musicais, acompanhando diversos ritmos e melodias.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['música', 'ritmo', 'instrumentos', 'sons', 'palmas', 'melodia', 'bandinha', 'canto', 'sonoridade'],
    relatedRights: ['Expressar', 'Brincar', 'Explorar']
  },
  {
    id: 'EI02TS02',
    code: 'EI02TS02',
    description: 'Utilizar materiais variados com possibilidades de manipulação (argila, massa de modelar), explorando cores, texturas, superfícies, planos, formas e volumes ao criar objetos tridimensionais.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['argila', 'massinha', 'modelagem', 'escultura', 'texturas', 'cores', 'tridimensional', 'artes visuais', 'formas'],
    relatedRights: ['Explorar', 'Expressar', 'Brincar']
  },
  {
    id: 'EI02TS03',
    code: 'EI02TS03',
    description: 'Utilizar diferentes fontes sonoras disponíveis no ambiente em brincadeiras cantadas, canções, músicas e melodias.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['fontes sonoras', 'cantigas de roda', 'músicas infantis', 'canções', 'brincadeiras cantadas', 'sonoplastia'],
    relatedRights: ['Brincar', 'Explorar', 'Expressar']
  },

  // --- Escuta, fala, pensamento e imaginação (EF) - EI02 ---
  {
    id: 'EI02EF01',
    code: 'EI02EF01',
    description: 'Dialogar com crianças e adultos, expressando seus desejos, necessidades, sentimentos e opiniões.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['diálogo', 'conversa', 'opinião', 'sentimentos', 'oralidade', 'fala', 'roda de conversa', 'expressão'],
    relatedRights: ['Expressar', 'Conviver', 'Participar']
  },
  {
    id: 'EI02EF02',
    code: 'EI02EF02',
    description: 'Identificar e criar diferentes sons e reconhecer rimas e aliterações em cantigas de roda e textos poéticos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['rimas', 'aliterações', 'cantigas de roda', 'poesia', 'parlendas', 'sons', 'consciência fonológica'],
    relatedRights: ['Brincar', 'Explorar']
  },
  {
    id: 'EI02EF03',
    code: 'EI02EF03',
    description: 'Demonstrar interesse e atenção ao ouvir a leitura de histórias e outros textos, diferenciando escrita de ilustrações, e acompanhando, com orientação do adulto-leitor, a direção da leitura (de cima para baixo, da esquerda para a direita).',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['leitura de histórias', 'livros', 'direção da leitura', 'letras', 'ilustrações', 'atenção', 'escuta'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI02EF04',
    code: 'EI02EF04',
    description: 'Formular e responder perguntas sobre fatos da história narrada, identificando cenários, personagens e principais acontecimentos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['compreensão', 'perguntas', 'respostas', 'personagens', 'cenário', 'história', 'enredo', 'interpretação'],
    relatedRights: ['Participar', 'Expressar']
  },
  {
    id: 'EI02EF05',
    code: 'EI02EF05',
    description: 'Relatar experiências e fatos acontecidos, histórias ouvidas, filmes ou peças teatrais assistidos etc.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['relato oral', 'novidades', 'férias', 'final de semana', 'reconto', 'cinema', 'teatro', 'memória'],
    relatedRights: ['Expressar', 'Conviver']
  },
  {
    id: 'EI02EF06',
    code: 'EI02EF06',
    description: 'Criar e contar histórias oralmente, com base em imagens ou temas sugeridos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['criação de histórias', 'imaginação', 'narrativa', 'figuras', 'faz de conta', 'oralidade', 'reconto'],
    relatedRights: ['Brincar', 'Expressar']
  },
  {
    id: 'EI02EF07',
    code: 'EI02EF07',
    description: 'Manusear diferentes portadores textuais, demonstrando reconhecer seus usos sociais.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['portadores de texto', 'livros', 'jornais', 'revistas', 'receitas', 'leitura', 'função social da escrita'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI02EF08',
    code: 'EI02EF08',
    description: 'Manipular textos e participar de situações de escuta para ampliar seu contato com diferentes gêneros textuais (parlendas, histórias de aventura, tirinhas, cartazes de sala, cardápios, notícias etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['parlendas', 'tirinhas', 'cartazes', 'cardápio', 'gêneros textuais', 'escuta', 'leitura compartilhada'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI02EF09',
    code: 'EI02EF09',
    description: 'Manusear diferentes instrumentos e suportes de escrita para desenhar, traçar letras e outros sinais gráficos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['escrita espontânea', 'garatujas', 'letras', 'sinais gráficos', 'lápis de cor', 'canetinha', 'quadro', 'desenho'],
    relatedRights: ['Explorar', 'Expressar']
  },

  // --- Espaços, tempos, quantidades, relações e transformações (ET) - EI02 ---
  {
    id: 'EI02ET01',
    code: 'EI02ET01',
    description: 'Explorar e descrever semelhanças e diferenças entre as características e propriedades dos objetos (textura, massa, tamanho).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['propriedades dos objetos', 'tamanho', 'peso', 'massa', 'textura', 'áspero', 'liso', 'pesado', 'leve', 'comparação'],
    relatedRights: ['Explorar']
  },
  {
    id: 'EI02ET02',
    code: 'EI02ET02',
    description: 'Observar, relatar e descrever incidentes do cotidiano e fenômenos naturais (luz solar, vento, chuva etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['fenômenos da natureza', 'clima', 'tempo', 'chuva', 'sol', 'vento', 'natureza', 'observação do tempo', 'calendário'],
    relatedRights: ['Explorar', 'Expressar']
  },
  {
    id: 'EI02ET03',
    code: 'EI02ET03',
    description: 'Compartilhar, com outras crianças, situações de cuidado de plantas e animais nos espaços da instituição e fora dela.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['plantas', 'horta', 'animais', 'meio ambiente', 'cuidado', 'natureza', 'regar plantas', 'sustentabilidade'],
    relatedRights: ['Conviver', 'Participar', 'Explorar']
  },
  {
    id: 'EI02ET04',
    code: 'EI02ET04',
    description: 'Identificar relações espaciais (dentro e fora, em cima, embaixo, acima, abaixo, entre e do lado) e temporais (antes, durante e depois).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['noções espaciais', 'dentro e fora', 'em cima e embaixo', 'do lado', 'antes e depois', 'tempo e espaço', 'matemática'],
    relatedRights: ['Explorar', 'Brincar']
  },
  {
    id: 'EI02ET05',
    code: 'EI02ET05',
    description: 'Classificar objetos, considerando determinado atributo (tamanho, peso, cor, forma etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['classificação', 'agrupamento', 'cores', 'formas geométricas', 'tamanhos', 'separar blocos', 'matemática'],
    relatedRights: ['Explorar', 'Brincar']
  },
  {
    id: 'EI02ET06',
    code: 'EI02ET06',
    description: 'Utilizar conceitos básicos de tempo (agora, antes, durante, depois, ontem, hoje, amanhã, lento, rápido, depressa, devagar).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['noções de tempo', 'ontem', 'hoje', 'amanhã', 'calendário', 'rotina', 'antes e depois', 'rápido e devagar'],
    relatedRights: ['Explorar', 'Conhecer-se']
  },
  {
    id: 'EI02ET07',
    code: 'EI02ET07',
    description: 'Contar oralmente objetos, pessoas, livros etc., em contextos diversos e significativos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['contagem oral', 'quantidades', 'números', 'quantos somos', 'chamada', 'contar brinquedos', 'matemática'],
    relatedRights: ['Brincar', 'Explorar', 'Participar']
  },
  {
    id: 'EI02ET08',
    code: 'EI02ET08',
    description: 'Registrar com números a quantidade de crianças (meninas e meninos, presentes e ausentes) e a quantidade de objetos da mesma natureza (bonecas, bolas, livros etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)',
    ageGroupCode: 'EI02',
    keywords: ['registro numérico', 'quantidades', 'presentes e ausentes', 'meninos e meninas', 'quantos somos', 'tabela', 'gráfico'],
    relatedRights: ['Participar', 'Explorar']
  },

  // =========================================================================
  // GRUPO 3 — CRIANÇAS PEQUENAS (4 a 5 anos e 11 meses) — EI03 (32 Objetivos)
  // =========================================================================

  // --- O eu, o outro e o nós (EO) - EI03 ---
  {
    id: 'EI03EO01',
    code: 'EI03EO01',
    description: 'Demonstrar empatia pelos outros, percebendo que as pessoas têm diferentes sentimentos, necessidades e maneiras de pensar e agir.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['empatia', 'sentimentos', 'emoções', 'acolhimento', 'amizade', 'respeito', 'compreensão do outro', 'roda de conversa'],
    relatedRights: ['Conviver', 'Conhecer-se']
  },
  {
    id: 'EI03EO02',
    code: 'EI03EO02',
    description: 'Agir de maneira independente, com confiança em suas capacidades, reconhecendo suas conquistas e limitações.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['independência', 'autonomia', 'confiança', 'autoestima', 'desafios', 'tomada de decisão', 'superação'],
    relatedRights: ['Conhecer-se', 'Participar']
  },
  {
    id: 'EI03EO03',
    code: 'EI03EO03',
    description: 'Ampliar as relações interpessoais, desenvolvendo atitudes de participação e cooperação.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['cooperação', 'trabalho em grupo', 'ajuda mútua', 'trabalho coletivo', 'participação', 'brincadeiras em equipe'],
    relatedRights: ['Conviver', 'Participar']
  },
  {
    id: 'EI03EO04',
    code: 'EI03EO04',
    description: 'Comunicar suas ideias e sentimentos a pessoas e grupos diversos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['comunicação', 'expressar sentimentos', 'ideias', 'opiniões', 'apresentação', 'roda de conversa', 'oralidade'],
    relatedRights: ['Expressar', 'Conviver', 'Participar']
  },
  {
    id: 'EI03EO05',
    code: 'EI03EO05',
    description: 'Demonstrar valorização das características de seu corpo e respeitar as características dos outros (crianças e adultos) com os quais convive.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['identidade', 'autoimagem', 'esquema corporal', 'diversidade', 'respeito às diferenças', 'projeto identidade', 'autorretrato'],
    relatedRights: ['Conhecer-se', 'Conviver']
  },
  {
    id: 'EI03EO06',
    code: 'EI03EO06',
    description: 'Manifestar interesse e respeito por diferentes culturas e modos de vida.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['cultura', 'tradições', 'diversidade cultural', 'povos indígenas', 'afro-brasileira', 'folclore', 'respeito', 'família'],
    relatedRights: ['Conviver', 'Explorar']
  },
  {
    id: 'EI03EO07',
    code: 'EI03EO07',
    description: 'Usar estratégias pautadas no respeito mútuo para lidar com conflitos nas interações com crianças e adultos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EO',
    fieldName: 'O eu, o outro e o nós',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['resolução de conflitos', 'respeito mútuo', 'diálogo', 'paz', 'combinados de convivência', 'escuta ativa'],
    relatedRights: ['Conviver', 'Expressar']
  },

  // --- Corpo, gestos e movimentos (CG) - EI03 ---
  {
    id: 'EI03CG01',
    code: 'EI03CG01',
    description: 'Criar com o corpo formas diversificadas de expressão de sentimentos, sensações e pensamentos, tanto nas brincadeiras quanto nas danças e peças teatrais.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['dança', 'teatro', 'expressão corporal', 'dramatização', 'mímica', 'música', 'brincadeiras de faz de conta', 'coreografia'],
    relatedRights: ['Brincar', 'Expressar', 'Explorar']
  },
  {
    id: 'EI03CG02',
    code: 'EI03CG02',
    description: 'Demonstrar controle e adequação do uso de seu corpo em brincadeiras e jogos, escuta e recontagem de histórias, atividades artísticas, entre outras possibilidades.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['controle corporal', 'postura', 'equilíbrio', 'jogos de regras', 'escuta atenta', 'esquema corporal', 'circuito motor'],
    relatedRights: ['Brincar', 'Conhecer-se']
  },
  {
    id: 'EI03CG03',
    code: 'EI03CG03',
    description: 'Criar movimentos, gestos, olhares e mímicas em brincadeiras, jogos e atividades artísticas como dança, teatro e música.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['mímica', 'gestos', 'artes cênicas', 'expressão facial', 'teatro infantil', 'dança criativa', 'jogos dramáticos'],
    relatedRights: ['Brincar', 'Expressar']
  },
  {
    id: 'EI03CG04',
    code: 'EI03CG04',
    description: 'Adotar hábitos de autocuidado relacionados a higiene, alimentação, conforto e aparência.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['higiene', 'lavar as mãos', 'escovação', 'lanche saudável', 'autocuidado', 'saúde', 'organização pessoal', 'rotina'],
    relatedRights: ['Conhecer-se', 'Participar']
  },
  {
    id: 'EI03CG05',
    code: 'EI03CG05',
    description: 'Coordenar suas habilidades manuais no atendimento adequado a seus interesses e necessidades em situações diversas.',
    area: 'Educação Infantil',
    fieldOfExperience: 'CG',
    fieldName: 'Corpo, gestos e movimentos',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['coordenação motora fina', 'tesoura', 'recorte e colagem', 'desenho', 'pintura', 'dobradura', 'massinha', 'alinhavo', 'grafomotricidade'],
    relatedRights: ['Explorar', 'Expressar']
  },

  // --- Traços, sons, cores e formas (TS) - EI03 ---
  {
    id: 'EI03TS01',
    code: 'EI03TS01',
    description: 'Utilizar sons produzidos por materiais, objetos e instrumentos musicais durante brincadeiras de faz de conta, encenações, criações musicais, festas.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['instrumentos musicais', 'sonoplastia', 'faz de conta', 'encenação', 'criação musical', 'ritmo', 'bandinha rítmica'],
    relatedRights: ['Brincar', 'Explorar', 'Expressar']
  },
  {
    id: 'EI03TS02',
    code: 'EI03TS02',
    description: 'Expressar-se livremente por meio de desenho, pintura, colagem, dobradura e escultura, criando produções bidimensionais e tridimensionais.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['desenho', 'pintura', 'colagem', 'dobradura', 'origami', 'escultura', 'artes visuais', 'artes plásticas', 'criatividade', 'recorte'],
    relatedRights: ['Expressar', 'Explorar', 'Brincar']
  },
  {
    id: 'EI03TS03',
    code: 'EI03TS03',
    description: 'Reconhecer as qualidades do som (intensidade, duração, altura e timbre), utilizando-as em suas produções sonoras e ao ouvir músicas e sons.',
    area: 'Educação Infantil',
    fieldOfExperience: 'TS',
    fieldName: 'Traços, sons, cores e formas',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['qualidades do som', 'timbre', 'altura', 'grave e agudo', 'forte e fraco', 'longo e curto', 'apreciação musical', 'educação musical'],
    relatedRights: ['Explorar', 'Expressar']
  },

  // --- Escuta, fala, pensamento e imaginação (EF) - EI03 ---
  {
    id: 'EI03EF01',
    code: 'EI03EF01',
    description: 'Expressar ideias, desejos e sentimentos sobre suas vivências, por meio da linguagem oral e escrita (escrita não convencional), de fotos, desenhos e outras formas de expressão.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['oralidade', 'expressão', 'escrita espontânea', 'desenho', 'fotos', 'roda de conversa', 'relato', 'linguagem'],
    relatedRights: ['Expressar', 'Conhecer-se', 'Conviver']
  },
  {
    id: 'EI03EF02',
    code: 'EI03EF02',
    description: 'Inventar brincadeiras cantadas, poemas e canções, criando rimas, aliterações e ritmos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['rimas', 'poemas', 'parlendas', 'trovas', 'canções', 'aliteração', 'brincadeiras cantadas', 'consciência fonológica'],
    relatedRights: ['Brincar', 'Expressar', 'Explorar']
  },
  {
    id: 'EI03EF03',
    code: 'EI03EF03',
    description: 'Escolher e folhear livros, procurando orientar-se por temas e ilustrações e tentando identificar palavras conhecidas.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['livros', 'biblioteca', 'cantinho da leitura', 'folhear', 'leitura de imagens', 'identificar palavras', 'letras'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI03EF04',
    code: 'EI03EF04',
    description: 'Recontar histórias ouvidas e planejar coletivamente roteiros de vídeos e de encenações, definindo os contextos, os personagens, a estrutura da história.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['reconto de histórias', 'contação de histórias', 'teatro', 'roteiro', 'personagens', 'enredo', 'fantoches', 'dramatização'],
    relatedRights: ['Brincar', 'Participar', 'Expressar']
  },
  {
    id: 'EI03EF05',
    code: 'EI03EF05',
    description: 'Recontar histórias ouvidas para produção de reconto escrito, tendo o professor como escriba.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['professor escriba', 'produção de texto coletivo', 'reconto escrito', 'registro de histórias', 'alfabetização e letramento'],
    relatedRights: ['Participar', 'Expressar']
  },
  {
    id: 'EI03EF06',
    code: 'EI03EF06',
    description: 'Produzir suas próprias histórias orais e escritas (escrita espontânea), em situações com função social significativa.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['criação de histórias', 'escrita espontânea', 'livro da turma', 'autoria', 'narrativa', 'imaginação', 'letramento'],
    relatedRights: ['Expressar', 'Brincar']
  },
  {
    id: 'EI03EF07',
    code: 'EI03EF07',
    description: 'Levantar hipóteses sobre gêneros textuais veiculados em portadores conhecidos, recorrendo a estratégias de observação gráfica e/ou de leitura.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['gêneros textuais', 'portadores de texto', 'receitas', 'notícias', 'cartazes', 'convites', 'rótulos', 'leitura'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI03EF08',
    code: 'EI03EF08',
    description: 'Selecionar livros e textos de gêneros conhecidos para a leitura de um adulto e/ou para sua própria leitura (partindo de seu repertório sobre esses textos, como a recuperação pela memória, pela leitura das ilustrações etc.).',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['escolha de livros', 'repertório literário', 'leitura de ilustrações', 'memória', 'cantinho do livro', 'literatura infantil'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI03EF09',
    code: 'EI03EF09',
    description: 'Levantar hipóteses em relação à linguagem escrita, registrando palavras e frases, por meio de escrita espontânea.',
    area: 'Educação Infantil',
    fieldOfExperience: 'EF',
    fieldName: 'Escuta, fala, pensamento e imaginação',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['hipóteses de escrita', 'escrita espontânea', 'letras', 'palavras', 'vogais', 'alfabeto', 'nome próprio', 'letramento'],
    relatedRights: ['Explorar', 'Expressar']
  },

  // --- Espaços, tempos, quantidades, relações e transformações (ET) - EI03 ---
  {
    id: 'EI03ET01',
    code: 'EI03ET01',
    description: 'Estabelecer relações de comparação entre objetos, observando suas propriedades (tamanho, peso, cor, forma, textura).',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['comparação', 'propriedades dos objetos', 'tamanho', 'peso', 'cor', 'forma', 'textura', 'maior e menor', 'pesado e leve'],
    relatedRights: ['Explorar']
  },
  {
    id: 'EI03ET02',
    code: 'EI03ET02',
    description: 'Observar e descrever mudanças em diferentes materiais, resultantes de ações sobre eles, em experimentos envolvendo fenômenos naturais e artificiais.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['experimentos', 'ciência', 'misturas', 'gelo', 'água', 'transformação da matéria', 'culinária', 'fenômenos naturais'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI03ET03',
    code: 'EI03ET03',
    description: 'Identificar e selecionar fontes de informações, para responder a questões sobre a natureza, seus fenômenos, sua conservação.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['natureza', 'animais', 'plantas', 'meio ambiente', 'preservação', 'pesquisa', 'curiosidades', 'enciclopédias'],
    relatedRights: ['Explorar', 'Participar']
  },
  {
    id: 'EI03ET04',
    code: 'EI03ET04',
    description: 'Registrar observações, manipulações e medidas, usando múltiplas linguagens (desenho, registro por números ou escrita espontânea), em diferentes suportes.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['registro de observações', 'desenho científico', 'gráficos', 'tabelas', 'medidas', 'experiência', 'relatório'],
    relatedRights: ['Explorar', 'Expressar']
  },
  {
    id: 'EI03ET05',
    code: 'EI03ET05',
    description: 'Classificar objetos e figuras de acordo com suas semelhanças e diferenças.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['classificação', 'agrupamento', 'formas geométricas', 'cores', 'critérios lógicos', 'semelhanças e diferenças', 'jogos de raciocínio'],
    relatedRights: ['Explorar', 'Brincar']
  },
  {
    id: 'EI03ET06',
    code: 'EI03ET06',
    description: 'Relatar fatos importantes sobre seu nascimento e desenvolvimento, a história dos seus familiares e da sua comunidade.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['história pessoal', 'árvore genealógica', 'família', 'nascimento', 'comunidade', 'tempo histórico', 'linha do tempo'],
    relatedRights: ['Conhecer-se', 'Conviver', 'Expressar']
  },
  {
    id: 'EI03ET07',
    code: 'EI03ET07',
    description: 'Relacionar números às suas respectivas quantidades e identificar o antes, o depois e o entre em uma sequência numérica.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['números e quantidades', 'contagem', 'sequência numérica', 'antes e depois', 'numerais', 'matemática lúdica', 'jogos matemáticos'],
    relatedRights: ['Brincar', 'Explorar']
  },
  {
    id: 'EI03ET08',
    code: 'EI03ET08',
    description: 'Expressar medidas (peso, altura, dimensão, comprimento) e quantidades em brincadeiras, situações do cotidiano e registros gráficos.',
    area: 'Educação Infantil',
    fieldOfExperience: 'ET',
    fieldName: 'Espaços, tempos, quantidades, relações e transformações',
    ageGroup: 'Crianças pequenas (4 anos a 5 anos e 11 meses)',
    ageGroupCode: 'EI03',
    keywords: ['medidas', 'peso', 'altura', 'comprimento', 'fita métrica', 'balança', 'quantidades', 'comparação de medidas', 'receitas'],
    relatedRights: ['Explorar', 'Expressar', 'Brincar']
  }
];

/**
 * Maps standard class names (e.g., "KINDER 3", "Maternal", "Berçário") to the BNCC ageGroupCode.
 */
export function getAgeGroupFromClassName(className: string): 'EI01' | 'EI02' | 'EI03' {
  if (!className) return 'EI03';
  const norm = className.trim().toUpperCase();

  // EI01: Bebês (0 a 1 ano e 6 meses)
  if (
    norm.includes('BERÇÁRIO') ||
    norm.includes('BERCARIO') ||
    norm.includes('BEBÊ') ||
    norm.includes('BEBE') ||
    norm.includes('0 A 1') ||
    norm.includes('LACTENTES') ||
    norm.includes('EI01')
  ) {
    return 'EI01';
  }

  // EI02: Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)
  if (
    norm.includes('MATERNAL') ||
    norm.includes('MINI') ||
    norm.includes('KINDER 1') ||
    norm.includes('KINDER 2') ||
    norm.includes('K1') ||
    norm.includes('K2') ||
    norm.includes('TODDLER') ||
    norm.includes('G1') ||
    norm.includes('G2') ||
    norm.includes('G3') ||
    norm.includes('GRUPO 1') ||
    norm.includes('GRUPO 2') ||
    norm.includes('GRUPO 3') ||
    norm.includes('1 ANO') ||
    norm.includes('2 ANOS') ||
    norm.includes('3 ANOS') ||
    norm.includes('EI02')
  ) {
    return 'EI02';
  }

  // EI03: Crianças pequenas (4 a 5 anos e 11 meses) - Default for Kinder 3, Kinder 4, Pré 1, Pré 2, etc.
  return 'EI03';
}

/**
 * Returns a human-friendly age group title.
 */
export function getAgeGroupName(ageCode: 'EI01' | 'EI02' | 'EI03'): string {
  switch (ageCode) {
    case 'EI01':
      return 'Bebês (0 a 1 ano e 6 meses)';
    case 'EI02':
      return 'Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses)';
    case 'EI03':
      return 'Crianças pequenas (4 anos a 5 anos e 11 meses)';
    default:
      return 'Educação Infantil';
  }
}

/**
 * Returns field of experience visual properties (color, title, badge).
 */
export function getFieldVisuals(fieldCode: string): { name: string; bgLight: string; textDark: string; border: string; badgeBg: string } {
  switch (fieldCode) {
    case 'EO':
      return {
        name: 'O eu, o outro e o nós',
        bgLight: 'bg-emerald-50 dark:bg-emerald-950/30',
        textDark: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-200 dark:border-emerald-800',
        badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
      };
    case 'CG':
      return {
        name: 'Corpo, gestos e movimentos',
        bgLight: 'bg-amber-50 dark:bg-amber-950/30',
        textDark: 'text-amber-700 dark:text-amber-300',
        border: 'border-amber-200 dark:border-amber-800',
        badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
      };
    case 'TS':
      return {
        name: 'Traços, sons, cores e formas',
        bgLight: 'bg-purple-50 dark:bg-purple-950/30',
        textDark: 'text-purple-700 dark:text-purple-300',
        border: 'border-purple-200 dark:border-purple-800',
        badgeBg: 'bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200'
      };
    case 'EF':
      return {
        name: 'Escuta, fala, pensamento e imaginação',
        bgLight: 'bg-sky-50 dark:bg-sky-950/30',
        textDark: 'text-sky-700 dark:text-sky-300',
        border: 'border-sky-200 dark:border-sky-800',
        badgeBg: 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200'
      };
    case 'ET':
      return {
        name: 'Espaços, tempos, quantidades, relações e transformações',
        bgLight: 'bg-indigo-50 dark:bg-indigo-950/30',
        textDark: 'text-indigo-700 dark:text-indigo-300',
        border: 'border-indigo-200 dark:border-indigo-800',
        badgeBg: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200'
      };
    default:
      return {
        name: 'Campo de Experiência',
        bgLight: 'bg-slate-50 dark:bg-slate-900',
        textDark: 'text-slate-700 dark:text-slate-300',
        border: 'border-slate-200 dark:border-slate-700',
        badgeBg: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
      };
  }
}

/**
 * Fast & robust Hybrid Semantic/Pedagogical Suggester for a routine activity.
 */
export interface BnccSuggestionResult {
  item: BNCCItem;
  confidence: 'high' | 'medium' | 'possible';
  score: number;
  reason: string;
}

export function suggestBnccForRoutine({
  title = '',
  description = '',
  ageGroupCode = 'EI03',
  generalTheme = '',
  project = '',
  alreadyUsedCodes = []
}: {
  title: string;
  description: string;
  ageGroupCode?: 'EI01' | 'EI02' | 'EI03';
  generalTheme?: string;
  project?: string;
  alreadyUsedCodes?: string[];
}): BnccSuggestionResult[] {
  const combinedText = `${title} ${description} ${generalTheme} ${project}`.toLowerCase();
  if (!combinedText.trim()) return [];

  // 1. Filter deterministic by target age group
  const pool = BNCC_DATA.filter((item) => item.ageGroupCode === ageGroupCode);

  const scored: Array<{ item: BNCCItem; score: number; reason: string }> = [];

  for (const item of pool) {
    let score = 0;
    const matchReasons: string[] = [];

    // Check keywords matches
    if (item.keywords) {
      for (const kw of item.keywords) {
        if (combinedText.includes(kw.toLowerCase())) {
          score += 15;
          if (matchReasons.length < 2) {
            matchReasons.push(`termo "${kw}"`);
          }
        }
      }
    }

    // Direct words from description
    const descWords = item.description
      .toLowerCase()
      .split(/[ ,.;:()]+/)
      .filter((w) => w.length > 4);

    for (const w of descWords) {
      if (combinedText.includes(w)) {
        score += 6;
      }
    }

    // Contextual thematic boosts
    // 1. Stories / Literature / Reading
    if (
      (combinedText.includes('história') || combinedText.includes('livro') || combinedText.includes('conto') || combinedText.includes('leitura') || combinedText.includes('reconto') || combinedText.includes('escuta')) &&
      item.fieldOfExperience === 'EF'
    ) {
      score += 25;
      if (item.code.endsWith('04') || item.code.endsWith('03') || item.code.endsWith('08')) {
        score += 20;
        matchReasons.push('atividade de leitura e contação/reconto de histórias');
      }
    }

    // 2. Arts, Painting, Scissors, Collage, Modeling
    if (
      (combinedText.includes('recorte') || combinedText.includes('colagem') || combinedText.includes('pintura') || combinedText.includes('desenho') || combinedText.includes('massinha') || combinedText.includes('art')) &&
      (item.fieldOfExperience === 'TS' || (item.fieldOfExperience === 'CG' && item.code.endsWith('05')))
    ) {
      score += 25;
      if (item.code.endsWith('02') || item.code.endsWith('05')) {
        score += 20;
        matchReasons.push('expressão artística, plástica e motricidade');
      }
    }

    // 3. Circle time / Acolhida / Orality / Social interaction
    if (
      (combinedText.includes('roda') || combinedText.includes('conversa') || combinedText.includes('acolhida') || combinedText.includes('chamada') || combinedText.includes('sentimento') || combinedText.includes('emoç')) &&
      (item.fieldOfExperience === 'EO' || (item.fieldOfExperience === 'EF' && item.code.endsWith('01')))
    ) {
      score += 22;
      if (item.code.endsWith('04') || item.code.endsWith('01')) {
        score += 18;
        matchReasons.push('interação social, oralidade e expressão de ideias/sentimentos');
      }
    }

    // 4. Numbers, Counting, Quantities, Geometry, Math
    if (
      (combinedText.includes('contagem') || combinedText.includes('contar') || combinedText.includes('número') || combinedText.includes('quantidade') || combinedText.includes('forma') || combinedText.includes('matemática') || combinedText.includes('calendário') || combinedText.includes('quantos somos')) &&
      item.fieldOfExperience === 'ET'
    ) {
      score += 28;
      if (item.code.endsWith('07') || item.code.endsWith('08') || item.code.endsWith('05') || item.code.endsWith('01')) {
        score += 20;
        matchReasons.push('contagem, relações numéricas e noções lógico-matemáticas');
      }
    }

    // 5. Music, Song, Rhythm, Sound
    if (
      (combinedText.includes('música') || combinedText.includes('canto') || combinedText.includes('canção') || combinedText.includes('ritmo') || combinedText.includes('som') || combinedText.includes('cantiga') || combinedText.includes('bandinha')) &&
      (item.fieldOfExperience === 'TS' || item.fieldOfExperience === 'CG')
    ) {
      score += 25;
      if (item.code.endsWith('01') || item.code.endsWith('03')) {
        score += 15;
        matchReasons.push('exploração musical, rítmica e sonora');
      }
    }

    // 6. Body, Movement, Dance, Outdoor Park, Circuit
    if (
      (combinedText.includes('parque') || combinedText.includes('movimento') || combinedText.includes('circuito') || combinedText.includes('dança') || combinedText.includes('educação física') || combinedText.includes('pular') || combinedText.includes('correr') || combinedText.includes('brincadeira')) &&
      item.fieldOfExperience === 'CG'
    ) {
      score += 25;
      matchReasons.push('movimento corporal, jogos e esquema motor');
    }

    // 7. Hygiene, Snack, Rest, Bath, Devotional
    if (
      (combinedText.includes('higiene') || combinedText.includes('banheiro') || combinedText.includes('lavar as mãos') || combinedText.includes('lanche') || combinedText.includes('alimentação') || combinedText.includes('descanso') || combinedText.includes('devocional')) &&
      ((item.fieldOfExperience === 'EO' && item.code.endsWith('05')) || (item.fieldOfExperience === 'CG' && item.code.endsWith('04')) || (item.fieldOfExperience === 'EO' && item.code.endsWith('01')))
    ) {
      score += 24;
      matchReasons.push('hábitos de autocuidado, bem-estar e convivência');
    }

    // Slight penalty if heavily used in this week to promote curricular diversity, but keep it available
    if (alreadyUsedCodes && alreadyUsedCodes.includes(item.code)) {
      const timesUsed = alreadyUsedCodes.filter((c) => c === item.code).length;
      score -= Math.min(timesUsed * 3, 10);
    }

    if (score > 12) {
      let finalReason = '';
      if (matchReasons.length > 0) {
        finalReason = `Relaciona-se a ${matchReasons.join(' e ')}.`;
      } else {
        finalReason = `Alinhado ao campo "${item.fieldName}" e às ações descritas na atividade.`;
      }
      scored.push({ item, score, reason: finalReason });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, 4).map((s, idx) => {
    let confidence: 'high' | 'medium' | 'possible' = 'possible';
    if (s.score >= 40 || idx === 0) {
      confidence = 'high';
    } else if (s.score >= 25) {
      confidence = 'medium';
    }
    return {
      item: s.item,
      confidence,
      score: s.score,
      reason: s.reason
    };
  });
}

/**
 * Validate BNCC database integrity.
 */
export function validateBnccIntegrity(): {
  total: number;
  ei01Count: number;
  ei02Count: number;
  ei03Count: number;
  fieldsCount: number;
  isComplete: boolean;
  duplicates: string[];
} {
  const codes = new Set<string>();
  const duplicates: string[] = [];
  const fields = new Set<string>();

  let ei01 = 0;
  let ei02 = 0;
  let ei03 = 0;

  for (const item of BNCC_DATA) {
    if (codes.has(item.code)) {
      duplicates.push(item.code);
    }
    codes.add(item.code);
    fields.add(item.fieldOfExperience);

    if (item.ageGroupCode === 'EI01') ei01++;
    if (item.ageGroupCode === 'EI02') ei02++;
    if (item.ageGroupCode === 'EI03') ei03++;
  }

  return {
    total: BNCC_DATA.length,
    ei01Count: ei01,
    ei02Count: ei02,
    ei03Count: ei03,
    fieldsCount: fields.size,
    isComplete: BNCC_DATA.length === 93 && duplicates.length === 0 && fields.size === 5,
    duplicates
  };
}
