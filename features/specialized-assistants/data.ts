import { Assistant } from './types';

export const assistants: Assistant[] = [
    {
        id: 'creativity',
        title: 'Despertar minha criatividade',
        basePrompt: 'Estou travado criativamente sobre [tema]. Gere 10 ideias originais, não óbvias, usando abordagens diferentes (analogia, inversão, exagero, restrição). Para cada ideia, explique em 1 frase por que ela é interessante e em que contexto funciona melhor.',
        questions: [
            { id: 'tema', question: 'Qual é o tema ou problema criativo?', placeholder: 'Ex: Marketing para cafeteria' }
        ]
    },
    {
        id: 'humanize',
        title: 'Humanizar texto de IA',
        basePrompt: 'Reescreva o texto abaixo para soar 100% humano. Remova linguagem robótica, torne o fluxo natural, varie o ritmo das frases e preserve o significado original. Público-alvo: [perfil]. Tom: [tom]. Texto: [texto].',
        questions: [
            { id: 'texto', question: 'Cole o texto ou anexe o arquivo que deseja humanizar.', placeholder: 'Texto gerado por IA...' },
            { id: 'perfil', question: 'Qual é o público-alvo?', placeholder: 'Ex: Jovens profissionais' },
            { id: 'tom', question: 'Qual tom deseja?', placeholder: 'Ex: Descontraído e direto' }
        ]
    },
    {
        id: 'feedback-form',
        title: 'Gerar formulário de satisfação do cliente',
        basePrompt: 'Crie um formulário de satisfação para clientes de [produto]. Objetivo: identificar pontos fortes, fricções e chances de melhoria. Gere até 10 perguntas, misturando NPS, escala Likert e perguntas abertas. Explique rapidamente o objetivo de cada pergunta.',
        questions: [
            { id: 'produto', question: 'Qual é o produto ou serviço?', placeholder: 'Ex: Atendimento via WhatsApp' }
        ]
    },
    {
        id: 'summarize',
        title: 'Resumir documentos longos',
        basePrompt: 'Resuma o texto abaixo em até [topicos] tópicos claros. Destaque: decisões importantes, riscos, oportunidades e próximos passos. Não interprete além do conteúdo. Texto: [texto].',
        questions: [
            { id: 'texto', question: 'Cole o texto do documento aqui ou anexe o arquivo que deseja resumir.', placeholder: 'Cole o texto ou envie um arquivo...' },
            { id: 'topicos', question: 'Quantos tópicos deseja no seu resumo? (Ex: 5 ou 10)', placeholder: 'Ex: 5' }
        ]
    },
    {
        id: 'whatsapp',
        title: 'Criar respostas padrão para WhatsApp',
        basePrompt: 'Crie respostas prontas para [situacao]. As mensagens devem ser educadas, objetivas e adaptáveis. Gere 3 variações: curta, média e detalhada. Canal: [canal]. Tom: [tom].',
        questions: [
            { id: 'situacao', question: 'Qual a situação?', placeholder: 'Ex: Cliente reclamando de atraso' },
            { id: 'canal', question: 'Qual canal?', placeholder: 'WhatsApp' },
            { id: 'tom', question: 'Qual tom?', placeholder: 'Ex: Empático e resolutivo' }
        ]
    },
    {
        id: 'organize-ideas',
        title: 'Organizar ideias soltas',
        basePrompt: 'Organize as ideias abaixo em uma estrutura lógica. Crie categorias, subcategorias e uma sequência coerente. Não adicione ideias novas. Conteúdo bruto: [conteudo].',
        questions: [
            { id: 'conteudo', question: 'Cole as ideias.', placeholder: 'Ideia 1, Ideia 2, etc...' }
        ]
    },
    {
        id: 'checklist',
        title: 'Criar checklist operacional',
        basePrompt: 'Crie um checklist passo a passo para executar [tarefa]. O checklist deve ser claro, sequencial e sem ambiguidades, pensado para alguém que nunca fez isso antes.',
        questions: [
            { id: 'tarefa', question: 'Qual tarefa ou processo?', placeholder: 'Ex: Onboarding de novo funcionário' }
        ]
    },
    {
        id: 'adjust-tone',
        title: 'Ajustar tom de texto',
        basePrompt: 'Reescreva o texto abaixo ajustando exclusivamente o tom para: [tom]. Não altere a mensagem central nem acrescente informações. Texto: [texto].',
        questions: [
            { id: 'texto', question: 'Cole o texto ou anexe o arquivo que deseja ajustar.', placeholder: 'Seu texto original...' },
            { id: 'tom', question: 'Qual tom deseja?', placeholder: 'Ex: Mais formal e corporativo' }
        ]
    },
    {
        id: 'video-script',
        title: 'Gerar roteiro rápido (vídeo)',
        basePrompt: 'Crie um roteiro enxuto para [tipo] com duração de [duracao]. Estruture em abertura, desenvolvimento e fechamento. Objetivo: [objetivo]. Público: [publico]. Linguagem direta, sem floreios.',
        questions: [
            { id: 'tipo', question: 'É vídeo ou apresentação?', placeholder: 'Ex: Vídeo para Instagram Reels' },
            { id: 'duracao', question: 'Qual duração?', placeholder: 'Ex: 30 segundos' },
            { id: 'objetivo', question: 'Qual objetivo?', placeholder: 'Ex: Vender curso online' },
            { id: 'publico', question: 'Qual público?', placeholder: 'Ex: Empreendedores iniciantes' }
        ]
    }
];
