# Local Lakehouse Dashboard — Integração

Frontend do MVP do **Local Lakehouse** (API FastAPI v0.5.0 sobre a camada
Gold em Delta Lake). Este dashboard é uma página única e consome apenas
os endpoints reais expostos pelo repositório de referência.

## Endpoints consumidos

| Método | Rota | Uso |
| --- | --- | --- |
| GET | `/health` | Indicador de conexão no cabeçalho |
| GET | `/ready` | Painel "Diagnóstico da camada Gold" |
| GET | `/api/v1/data-quality` | KPIs agregados + gráfico diário |
| GET | `/api/v1/daily-summary` | Tabela de resumos diários |
| GET | `/api/v1/daily-summary/{event_date}` | Painel de detalhe |
| GET | `/api/v1/routes/{event_date}` | Rota GPS (GeoJSON) |

O frontend **não inventa** endpoints (`/api/health`, `/api/devices`,
`/positions/latest`, etc. **não existem** e não devem ser chamados).

## Configuração

Crie um `.env` na raiz baseado em `.env.example`:

```
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK_DATA=true
```

- `VITE_API_BASE_URL` — URL do backend FastAPI, sem barra final.
- `VITE_USE_MOCK_DATA` — `true` usa dados sintéticos coerentes com o
  contrato v0.5.0 (útil para explorar a UI sem a API rodando). Defina
  `false` para consumir a API real. Uma faixa amarela é exibida enquanto
  os mocks estão ativos.

## Execução

```bash
bun install
bun run dev
```

A UI abre em `http://localhost:8080`. A API precisa habilitar CORS para
essa origem:

```python
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080"],
    allow_methods=["GET"],
    allow_headers=["*"],
)
```

## Notas de exibição

- Coordenadas GeoJSON são consumidas na ordem `[longitude, latitude]` e
  invertidas para `[latitude, longitude]` ao alimentar o Leaflet.
- `odometer_delta_raw` é exibido como número puro com o rótulo
  "unidade não confirmada" — nunca convertido para km.
- Erros HTTP 404/409 do backend são tratados como estados de UI
  (nenhum dado / dispositivo obrigatório), não como falhas globais.
- Nenhum endpoint requer autenticação; nenhum header extra é enviado.
