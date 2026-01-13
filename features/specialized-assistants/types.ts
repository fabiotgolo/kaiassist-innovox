export interface AssistantQuestion {
    id: string;
    question: string;
    placeholder?: string;
}

export interface Assistant {
    id: string;
    title: string;
    basePrompt: string;
    questions: AssistantQuestion[];
}
