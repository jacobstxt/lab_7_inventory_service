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