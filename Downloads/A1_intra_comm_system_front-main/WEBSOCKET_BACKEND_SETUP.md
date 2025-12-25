# 🔌 WebSocket Backend Setup (Django Channels)

Frontend ახლა სრულად მზად არის WebSocket-ით მუშაობისთვის! თქვენ უნდა დააყენოთ Backend WebSocket support.

## 📦 1. დააყენეთ Django Channels

```bash
cd backend  # თქვენი Backend დირექტორიაში
source venv/bin/activate  # Virtual environment გაააქტიურება

pip install channels channels-redis daphne
```

## ⚙️ 2. Settings.py კონფიგურაცია

`config/settings.py`-ში დაამატეთ:

```python
INSTALLED_APPS = [
    'daphne',  # ⚠️ უნდა იყოს პირველ ადგილზე!
    'django.contrib.admin',
    'django.contrib.auth',
    # ... სხვა apps
    'channels',
    'chat',
]

# ASGI Configuration
ASGI_APPLICATION = 'config.asgi.application'

# Channels Layer Configuration (In-Memory for Development)
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels.layers.InMemoryChannelLayer'
    }
}

# Production-ისთვის Redis-ის გამოყენება:
# CHANNEL_LAYERS = {
#     'default': {
#         'BACKEND': 'channels_redis.core.RedisChannelLayer',
#         'CONFIG': {
#             "hosts": [('127.0.0.1', 6379)],
#         },
#     },
# }
```

## 🔧 3. ASGI Configuration

შექმენით `config/asgi.py`:

```python
import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from channels.security.websocket import AllowedHostsOriginValidator
from chat.routing import websocket_urlpatterns

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

application = ProtocolTypeRouter({
    'http': get_asgi_application(),
    'websocket': AllowedHostsOriginValidator(
        AuthMiddlewareStack(
            URLRouter(websocket_urlpatterns)
        )
    ),
})
```

## 🎯 4. WebSocket Consumer

შექმენით `chat/consumers.py`:

```python
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token
from .models import ChatMessage
from .serializers import ChatMessageSerializer

User = get_user_model()

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_name = 'general'
        self.room_group_name = f'chat_{self.room_name}'
        self.user = None

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()
        
        # Send connection confirmation
        await self.send(text_data=json.dumps({
            'type': 'connection_established',
            'message': 'Connected to chat'
        }))

    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            message_type = data.get('type')

            if message_type == 'authenticate':
                # Authenticate user with token
                token_key = data.get('token')
                self.user = await self.authenticate_user(token_key)
                
                if self.user:
                    await self.send(text_data=json.dumps({
                        'type': 'authenticated',
                        'user_id': self.user.id,
                        'username': self.user.username
                    }))
                else:
                    await self.send(text_data=json.dumps({
                        'type': 'error',
                        'message': 'Authentication failed'
                    }))

            elif message_type == 'chat_message':
                # Handle chat message
                if not self.user:
                    await self.send(text_data=json.dumps({
                        'type': 'error',
                        'message': 'Not authenticated'
                    }))
                    return

                message_content = data.get('message')
                
                # Save message to database
                message = await self.save_message(self.user, message_content)
                
                # Broadcast message to room group
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'chat_message',
                        'message': message
                    }
                )

            elif message_type == 'typing':
                # Handle typing indicator
                if self.user:
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'typing_indicator',
                            'user_id': self.user.id,
                            'is_typing': data.get('is_typing', False)
                        }
                    )

        except json.JSONDecodeError:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Invalid JSON'
            }))
        except Exception as e:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': str(e)
            }))

    async def chat_message(self, event):
        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'new_message',
            'message': event['message']
        }))

    async def typing_indicator(self, event):
        # Send typing indicator to WebSocket
        # Don't send to the user who is typing
        if event['user_id'] != self.user.id if self.user else None:
            await self.send(text_data=json.dumps({
                'type': 'typing',
                'user_id': event['user_id'],
                'is_typing': event['is_typing']
            }))

    @database_sync_to_async
    def authenticate_user(self, token_key):
        try:
            token = Token.objects.select_related('user').get(key=token_key)
            return token.user
        except Token.DoesNotExist:
            return None

    @database_sync_to_async
    def save_message(self, user, content):
        message = ChatMessage.objects.create(
            user=user,
            message=content
        )
        
        # Serialize message
        serializer = ChatMessageSerializer(message)
        return serializer.data
```

## 🛣️ 5. WebSocket Routing

შექმენით `chat/routing.py`:

```python
from django.urls import path
from . import consumers

websocket_urlpatterns = [
    path('ws/chat/', consumers.ChatConsumer.as_asgi()),
]
```

## 🚀 6. Server-ის გაშვება

ახლა სერვერი უნდა გაუშვათ ASGI-თ (Daphne-ით):

```bash
# Development
daphne -b 0.0.0.0 -p 8000 config.asgi:application

# ან
python manage.py runserver 0.0.0.0:8000
# (Django 3.0+ ავტომატურად იყენებს ASGI-ს თუ daphne დაყენებულია)
```

## 🧪 7. შემოწმება

1. Backend გაუშვით: `daphne -b 0.0.0.0 -p 8000 config.asgi:application`
2. Frontend გაუშვით: `npm run dev`
3. გახსენით `http://localhost:3000`
4. Chat გვერდზე გადადით
5. Header-ში უნდა ჩანდეს **"Live"** მწვანე ინდიკატორით ✅

## 🔥 WebSocket Message Formats

Frontend აგზავნის:
```json
// Authentication
{"type": "authenticate", "token": "your-auth-token"}

// Send Message
{"type": "chat_message", "message": "Hello!"}

// Typing Indicator
{"type": "typing", "is_typing": true}
```

Backend აბრუნებს:
```json
// New Message
{
  "type": "new_message",
  "message": {
    "id": 1,
    "sender": 1,
    "sender_name": "John Doe",
    "content": "Hello!",
    "created_at": "2024-01-01T12:00:00Z",
    "edited": false,
    "seen_by": []
  }
}

// Typing Indicator
{
  "type": "typing",
  "user_id": 2,
  "is_typing": true
}
```

## 📊 Production Setup (Redis)

Production-ში Redis გამოიყენეთ:

```bash
# Install Redis
sudo apt-get install redis-server

# Start Redis
sudo service redis-server start

# Install Python Redis client
pip install channels-redis
```

`settings.py`-ში:
```python
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            "hosts": [('127.0.0.1', 6379)],
        },
    },
}
```

## ✅ რა იცვლება?

### წინ (Polling):
- ❌ API request ყოველ 500ms-ში
- ❌ Server დატვირთული
- ❌ 0.5 წამიანი delay

### ახლა (WebSocket):
- ✅ **ინსტანტური** მესიჯები (0ms delay)
- ✅ ერთი კავშირი - არა მრავალი request
- ✅ Real-time typing indicators
- ✅ "Live" status indicator
- ✅ ავტომატური reconnection

## 🎉 დასრულება

Frontend **სრულად მზადაა** WebSocket-ისთვის!

როცა Backend-ს დაამატებთ WebSocket support-ს:
1. Frontend ავტომატურად დაუკავშირდება
2. Header-ში გამოჩნდება "Live" მწვანე ინდიკატორით
3. მესიჯები **instant** გახდება
4. Refresh-ის აღარ გჭირდებათ!

---

**თუ WebSocket Backend არ გაქვთ:**
- Frontend ჯერ კიდევ HTTP API-ს გამოიყენებს (fallback)
- Header-ში ჩანს "Offline" წითელი ინდიკატორით
- Chat მუშაობს, მაგრამ optimistic updates-ით (HTTP)

როცა Backend მზად იქნება - უბრალოდ გაუშვით და Frontend ავტომატურად გადავა WebSocket-ზე! 🚀

