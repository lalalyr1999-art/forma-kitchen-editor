# Встраивание редактора кухни на мебельные сайты

Редактор подключается как самостоятельный модуль без React-приложения на стороне сайта. React и Three.js уже включены в собранный пакет.

## Сборка

```bash
npm install
npm run build:embed
```

Результат в `dist-embed`:

- `forma-kitchen-editor.umd.js` — подключение через `<script>` и глобальный объект `FormaKitchen`.
- `forma-kitchen-editor.esm.js` — подключение через ES-модуль.
- `forma-kitchen.css` — стили редактора.

## Подключение через script

```html
<link rel="stylesheet" href="/assets/forma-kitchen.css" />
<div id="kitchen-editor"></div>
<script src="/assets/forma-kitchen-editor.umd.js"></script>
<script>
  const editor = FormaKitchen.mountKitchenEditor('kitchen-editor', {
    onChange(project) {
      console.log('Проект изменён', project);
    },
  });

  // editor.unmount(); // удалить редактор и освободить ресурсы
  // editor.getProject(); // получить текущий проект
</script>
```

## Подключение через ES-модуль

```js
import { mountKitchenEditor } from '/assets/forma-kitchen-editor.esm.js';

const editor = mountKitchenEditor('kitchen-editor', {
  project: savedProject, // необязательный ProjectState
  onChange(project) {
    // Сохранение на сервер мебельного сайта.
  },
});
```

## Интеграционные замечания

- `project` — начальное состояние комнаты и объектов. Если оно не передано, используется стартовый гарнитур или проект из `localStorage`.
- `onChange` вызывается после каждого изменения проекта, включая первичную инициализацию.
- `getProject()` возвращает копию текущего состояния.
- `unmount()` размонтирует React и освободит ресурсы Three.js.
- Для нескольких сайтов используйте отдельные пространства ключей `localStorage` или передавайте проекты со своего backend.
- Для строгой изоляции от CSS и CSP мебельного сайта дополнительно можно встроить `embed.html` в `iframe`.
- `embed.html` в корне проекта — проверочная страница встраивания для `npm run dev`.
