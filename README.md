# G-Force Mobile

App mobile do aluno em Expo + React Native.

## Ambiente

1. Configure `EXPO_PUBLIC_API_URL` para o backend que o celular consegue alcançar.
   - Preferência: use o IP da sua máquina, por exemplo `http://192.168.x.x:3333`.
   - Em desenvolvimento, `http://localhost:3333` pode ser reescrito automaticamente para o host do Expo, mas o IP explícito continua sendo a opção mais previsível.
   - Se a tela de carregamento travar, o app mostra um erro com um botão "Tentar novamente" para restabelecer a sessão após corrigir o endereço.
2. Rode `pnpm install`
3. Rode `pnpm start` ou `pnpm android`

## Metro + pnpm

- `index.js` registra o `App` localmente, sem depender de `expo/AppEntry`, que quebra com o caminho relativo `../../App` dentro da árvore do `pnpm`.
- `metro.config.js` parte de `expo/metro-config`, preservando o serializer esperado pelo Expo, e ainda mantém `resolver.nodeModulesPaths` olhando para `MobileGForce/node_modules` e para a raiz do workspace, além de `watchFolders` apontando para o workspace compartilhado.

## Escopo atual

- login do aluno
- dashboard
- perfil
- treino
- dieta
- evolucao
- fotos e arquivos
