# Inventory Service (Lab 7)

Веб-сервіс обліку речей на Express.js 5 + PostgreSQL, що працює в Docker.

## Вимоги
- Docker і Docker Compose
- Git

## Запуск
```bash
git clone https://github.com/jacobstxt/lab_7_inventory_service.git
cd lab_7_inventory_service
cp .env.sample .env        # Windows: copy .env.sample .env
# відредагуйте .env: вкажіть власні POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB
docker compose up --build
```

Після запуску:
| Що | Адреса |
|---|---|
| Форма реєстрації | http://localhost:3000/RegisterForm.html |
| Форма пошуку | http://localhost:3000/SearchForm.html |
| Swagger UI | http://localhost:3000/docs |
| Відлагоджувач | `chrome://inspect` → `localhost:9229` |

## Зупинка
```bash
docker compose down        # дані та фото зберігаються
docker compose down -v     # повне очищення (видаляє базу і фото)
```

## Аргументи командного рядка
| Аргумент | Опис |
|---|---|
| `-h, --host` | адреса сервера (обов'язковий) |
| `-p, --port` | порт сервера (обов'язковий) |
| `-c, --cache` | директорія для фото (обов'язковий, створюється автоматично) |

У контейнері значення беруться з `.env` (`HOST`, `PORT`, `UPLOADS_DIR`).

## API

### Модель речі (Item)
| Поле | Тип | Хто задає | Опис |
|---|---|---|---|
| `id` | integer | сервер | унікальний ідентифікатор |
| `name` | string | клієнт, **обов'язкове** | назва, не порожня, ≤ 255 символів |
| `description` | string | клієнт, необов'язкове | опис, за замовчуванням `""` |
| `photoUrl` | string \| null | сервер | посилання на фото або `null`, якщо фото немає |
| `createdAt` | string (ISO 8601) | сервер | час створення |
| `updatedAt` | string (ISO 8601) | сервер | час останньої зміни |

Клієнт не може змінити `id`, `photoUrl`, `createdAt`, `updatedAt`: такі поля в запиті ігноруються.

### Формат помилки (однаковий для всіх операцій)
```json
{ "status": 404, "error": "Not Found", "message": "Item with id 7 not found" }
```

### Операції

| # | Дія | Метод і шлях | Content-Type запиту | Дані запиту | Успіх | Помилки |
|---|---|---|---|---|---|---|
| 1 | Форма реєстрації | `GET /RegisterForm.html` | — | — | `200` text/html | — |
| 2 | Форма пошуку | `GET /SearchForm.html` | — | — | `200` text/html | — |
| 3 | Зареєструвати річ | `POST /register` | `multipart/form-data` | `inventory_name` (string, обов.), `description` (string), `photo` (file) | `201` application/json — Item; заголовок `Location: /items/{id}` | `400` — немає назви, файл не зображення, файл > 5 МБ |
| 4 | Перелік речей | `GET /items` | — | — | `200` application/json — масив Item | — |
| 5 | Одна річ | `GET /items/{id}` | — | `id` (integer, шлях) | `200` application/json — Item | `400` — id не є цілим додатним числом; `404` — речі немає |
| 6 | Змінити назву та/або опис | `PATCH /items/{id}` | `application/json` | `name` (string), `description` (string); хоча б одне | `200` application/json — оновлений Item | `400` — порожнє тіло, порожня назва, невалідний id; `404` — речі немає |
| 7 | Отримати фото | `GET /items/{id}/photo` | — | `id` (integer, шлях) | `200` image/jpeg \| image/png \| image/webp | `400` — невалідний id; `404` — речі немає або фото не завантажене |
| 8 | Замінити фото | `PUT /items/{id}/photo` | `multipart/form-data` | `photo` (file, обов.) | `200` application/json — оновлений Item | `400` — немає файлу, не зображення, > 5 МБ, невалідний id; `404` — речі немає |
| 9 | Видалити річ | `DELETE /items/{id}` | — | `id` (integer, шлях) | `204` без тіла | `400` — невалідний id; `404` — речі немає |
| 10 | Пошук за id | `GET /search?id={id}&includePhoto=on` | — (query, `application/x-www-form-urlencoded`) | `id` (integer, обов.), `includePhoto` (прапорець, необов.) | `200` application/json — Item; `photoUrl` лише за наявності `includePhoto` | `400` — немає або невалідний id; `404` — речі немає |
| 11 | Документація | `GET /docs` | — | — | `200` text/html (Swagger UI) | — |

### Непідтримувані методи
Запит до існуючого шляху з іншим методом повертає `405 Method Not Allowed` з заголовком `Allow`:

| Шлях | `Allow` |
|---|---|
| `/register` | `POST` |
| `/items` | `GET` |
| `/items/{id}` | `GET, PATCH, DELETE` |
| `/items/{id}/photo` | `GET, PUT` |
| `/search` | `GET` |

Будь-який неіснуючий шлях повертає `404`.