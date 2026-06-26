# G-Force Mobile

App mobile do aluno em Expo + React Native.

## Expo Go Android

O projeto usa Expo SDK 54 para compatibilidade com Expo Go `Client version
54.0.8` e `Supported SDK 54`.

1. Rode `pnpm install`
2. Rode `pnpm validate`
3. Rode `npx expo-doctor`
4. Rode `pnpm start`
5. Abra o projeto no Expo Go e confirme que o app alcanca o estado inicial sem
   solicitar uma versao mais nova do Expo Go.

Falhas de acesso a API no Android devem ser registradas separadamente da
compatibilidade do runtime. Use `EXPO_PUBLIC_API_URL` com um host acessivel pelo
celular quando a validacao incluir o backend local.

## Ambiente

1. Configure `EXPO_PUBLIC_API_URL` para o backend que o celular consegue alcançar.
   - Preferência: use o IP da sua máquina, por exemplo `http://192.168.x.x:3333`.
   - Em desenvolvimento, `http://localhost:3333` pode ser reescrito automaticamente para o host do Expo, mas o IP explícito continua sendo a opção mais previsível.
   - Se a tela de carregamento travar, o app mostra um erro com um botão "Tentar novamente" para restabelecer a sessão após corrigir o endereço.
2. Rode `pnpm install`
3. Rode `pnpm start` ou `pnpm android`

## EAS Build e assinatura

O app mobile agora está preparado para usar EAS Build com credenciais gerenciadas pelo Expo.

### Pré-requisitos

1. Tenha conta no Expo e rode `pnpm eas:login`.
2. Rode `pnpm eas:init` uma vez para vincular o app ao projeto EAS.
   - Esse passo adiciona o `projectId` do Expo ao `app.json`. Esse ajuste deve ser commitado quando o projeto EAS for criado.
3. Defina `EXPO_PUBLIC_API_URL` no ambiente que será usado pelo build.
   - Para builds cloud, prefira configurar a variável em EAS Environment Variables.
   - Para builds locais, `.env` continua funcionando.
4. No primeiro build, aceite o fluxo de credenciais gerenciadas pelo Expo para Android e iOS.

### Perfis disponíveis

- `preview`: distribuição interna para validação do app assinado.
  - Android gera `apk` instalável.
  - iOS gera build assinado para distribuição interna.
- `production`: build de release para lojas.
  - Android gera `aab` para Google Play.
  - iOS gera build pronto para App Store Connect/TestFlight.

### Comandos de build

```bash
pnpm eas:build:android:preview
pnpm eas:build:ios:preview
pnpm eas:build:android:production
pnpm eas:build:ios:production
```

### Comandos de submit

```bash
pnpm eas:submit:android:preview
pnpm eas:submit:android:production
pnpm eas:submit:ios:preview
pnpm eas:submit:ios:production
```

### Observações operacionais

- O EAS Build ficou pinado em Node `20.19.4` e pnpm `10.13.1` para acompanhar a baseline do workspace.
- O versionamento nativo fica remoto no EAS. O perfil `production` usa `autoIncrement` para subir `versionCode` e `buildNumber` a cada release.
- `pnpm eas:version:sync` sincroniza as versões remotas de volta para o projeto local quando necessário.
- `preview` do Android envia para distribuição interna. `preview` do iOS pode exigir dispositivos registrados no Apple Developer Program.
- `production` do Android usa a track `production`. `production` do iOS envia o binário para o App Store Connect; a liberação final continua sendo feita no fluxo da Apple.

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
- fotos
