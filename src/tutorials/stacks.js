// Stacks do tutorial. Cada uma define a tarefa de exemplo que aparece no quadro.
// "id" deve ser igual ao slug do enum StackTutorial do back (front, back, mobile, gamedev, ia).
export const STACKS = [
  {
    id: 'front',
    titulo: 'Front-End',
    descricao: 'Interfaces com HTML, CSS, JavaScript e React.',
    tarefa: {
      titulo: 'Centralizar uma div',
      descricao: 'A div está dentro de um container chamado .pai. Escreva o CSS que a centralize na horizontal e na vertical.',
      instrucao: 'escreva o CSS do container .pai para centralizar a div na horizontal e na vertical.',
      exemplo: `.pai {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}`,
      linkExemplo: 'https://developer.mozilla.org/pt-BR/docs/Web/CSS/CSS_flexible_box_layout',
    },
  },
  {
    id: 'back',
    titulo: 'Back-End',
    descricao: 'APIs, regras de negócio e banco de dados.',
    tarefa: {
      titulo: 'Criar uma classe',
      descricao: 'Crie a classe Usuario com os atributos nome e email e um construtor que os receba. Pode ser em Java, Python ou na linguagem que preferir.',
      instrucao: 'crie a classe Usuario com nome, email e um construtor que receba os dois.',
      exemplo: `public class Usuario {
    private String nome;
    private String email;

    public Usuario(String nome, String email) {
        this.nome = nome;
        this.email = email;
    }
}`,
      linkExemplo: 'https://docs.oracle.com/javase/tutorial/java/javaOO/classes.html',
    },
  },
  {
    id: 'mobile',
    titulo: 'Mobile',
    descricao: 'Apps Android e iOS: telas e componentes.',
    tarefa: {
      titulo: 'Criar uma tela de boas-vindas',
      descricao: 'Crie uma tela que mostre o texto "Olá, BeeBytes!" e um botão "Entrar". Pode usar Kotlin, Flutter, React Native ou o que preferir.',
      instrucao: 'crie uma tela com o texto "Olá, BeeBytes!" e um botão "Entrar".',
      exemplo: `@Composable
fun TelaBoasVindas() {
    Column {
        Text("Olá, BeeBytes!")
        Button(onClick = { }) {
            Text("Entrar")
        }
    }
}`,
      linkExemplo: 'https://developer.android.com/compose',
    },
  },
  {
    id: 'gamedev',
    titulo: 'Game Dev',
    descricao: 'Movimento, pontuação e a lógica de um jogo.',
    tarefa: {
      titulo: 'Mover o personagem',
      descricao: 'Faça o personagem andar para a direita a cada quadro do jogo. Pode usar Unity, Godot ou qualquer engine.',
      instrucao: 'faça o personagem andar para a direita a cada quadro do jogo.',
      exemplo: `void Update() {
    transform.Translate(Vector3.right * 5f * Time.deltaTime);
}`,
      linkExemplo: 'https://docs.unity3d.com/Manual/index.html',
    },
  },
  {
    id: 'ia',
    titulo: 'Inteligência Artificial',
    descricao: 'Prompts, dados e modelos.',
    tarefa: {
      titulo: 'Escrever um prompt',
      descricao: 'Escreva um prompt pedindo para a IA explicar o que é uma API para uma criança de 10 anos.',
      instrucao: 'escreva um prompt pedindo para a IA explicar o que é uma API para uma criança de 10 anos.',
      exemplo: 'Explique o que é uma API para uma criança de 10 anos, usando uma analogia com um restaurante.',
      linkExemplo: 'https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/overview',
    },
  },
];

export const buscarStack = (id) => STACKS.find((s) => s.id === id);

// Campos usados pelo editor ilustrativo do tutorial do desenvolvedor.
// padrao = verificação leve (regex); dica aparece se o texto não bater com o padrão.
const EXTRAS_EDITOR = {
  front: {
    rotulo: 'Seu CSS',
    placeholder: 'Escreva o CSS do container .pai aqui',
    padrao: /center|auto|translate/i,
    dica: 'Dica: com Flexbox, use display: flex, justify-content: center e align-items: center no container.',
  },
  back: {
    rotulo: 'Sua classe',
    placeholder: 'Escreva sua classe aqui',
    padrao: /\bclass\b/i,
    dica: 'Dica: toda classe começa com a palavra class, seguida do nome (Usuario) e do corpo.',
  },
  mobile: {
    rotulo: 'Seu código',
    placeholder: 'Escreva o código da tela aqui',
    padrao: /text|button/i,
    dica: 'Dica: você precisa de dois componentes, um para o texto e outro para o botão.',
  },
  gamedev: {
    rotulo: 'Seu código',
    placeholder: 'Escreva o código de movimento aqui',
    padrao: /translate|position|velocity|move|\+=|\+\+/i,
    dica: 'Dica: a cada quadro, some um valor à posição X do personagem (e multiplique por deltaTime).',
  },
  ia: {
    rotulo: 'Seu prompt',
    placeholder: 'Escreva seu prompt aqui',
    padrao: /api/i,
    dica: 'Dica: diga o assunto (API), para quem é a explicação e, se quiser, o formato esperado.',
  },
};
STACKS.forEach((s) => Object.assign(s.tarefa, EXTRAS_EDITOR[s.id]));
