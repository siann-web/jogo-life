# O Resgate do Robo

Jogo educativo offline para a Oficina de Robotica 2026. O participante percorre desafios de binario, fluxogramas, trabalho em equipe e portas logicas para resgatar um robo e gerar seu certificado.

## Executar

Abra `index.html` diretamente no navegador. Nao exige servidor, build ou dependencias.

## Testar

Com Node.js instalado:

```powershell
npm test
```

## Progresso

O progresso da partida existe apenas enquanto a pagina estiver aberta. Ao atualizar ou fechar a pagina, a proxima partida comeca do inicio. O ranking local permanece salvo no `LocalStorage` e fica visivel na tela final.

## Fases

O jogo possui 7 fases de aprendizado e 1 certificado: binario, fluxograma, torre, portas logicas, loops, variaveis e missao final.

## Movimento

As instrucoes de movimento aparecem na tela inicial. Use `A/D` ou `Setas` para mover o robo e `W`, `Espaco` ou `Seta para cima` para pular. Todas as fases tambem oferecem botoes de movimento no painel. Nas fases 1 a 6, ao resolver o desafio, atravesse a ponte para voltar ao mapa. Na fase 7, o robo embarca na nave e retorna a Terra.

Na fase 1, pule e bata nos blocos por baixo para alternar os bits e fornecer a energia solicitada para a ponte, que muda a cada tentativa. Na fase 2, a ponte sobre o lago pode comecar levantada ou abaixada: observe o cenario e escolha as respostas do fluxograma para liberar a ponte de saida. Na fase 3, entre na area azul e use `E` ou o botao para arremessar em ate 3 segundos, sem invadir a zona vermelha; a posicao da torre muda a cada tentativa. Na fase 4, bata nos blocos para ajustar as chaves do circuito da ponte; o circuito muda ao repetir. Na fase 5, chegue ao terminal e programe uma repeticao por sensor perdido pela nave; a quantidade de sensores varia a cada tentativa.

Na fase 6, toque nos modulos de energia para incrementar a variavel `i`; no terminal, selecione seu valor final depois de coletar todos os modulos. A quantidade muda ao repetir. Na fase 7, aproxime-se do terminal e programe cinco comandos: cada `AVANCAR` ou `PULAR` percorre um trecho, `COLETAR` pega a chave na posicao do robo e `DECOLAR` embarca o robo na nave e o leva a Terra quando ele chega com a chave. O obstaculo e a chave mudam de posicao ao repetir; erros durante a execucao custam energia e permitem uma nova tentativa.

## Mapa

Apos informar nome e turma, o jogo abre um mapa-mundo com sete fases. Cada fase libera a proxima ao ser concluida, e as fases concluidas podem ser repetidas. Para entrar, aproxime o robo ate a fase ficar destacada e pressione `Enter` ou o botao `ENTRAR`; tambem e possivel escolher uma fase liberada diretamente pelos botoes do mapa. Ao concluir a fase 7, o robo chega a Terra e pode abrir o certificado. Depois, use o botao do mapa para retornar a Terra.
