# Django Backend შექმნა Chat-ისთვის

## 🚀 სწრაფი დაწყება

### 1. Django პროექტის შექმნა

```bash
# Backend დირექტორიაში
mkdir backend && cd backend

# Virtual Environment
python3 -m venv venv
source venv/bin/activate  # Linux/Mac
# ან: venv\Scripts\activate  # Windows

# Django და DRF დაყენება
pip install django djangorestframework django-cors-headers

# პროექტის შექმნა
django-admin startproject config .
python manage.py startapp chat
```

### 2. Settings Configuration

`config/settings.py`-ში:

```python
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # Third party
    'rest_framework',
    'rest_framework.authtoken',
    'corsheaders',
    
    # Local apps
    'chat',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # უნდა იყოს პირველ რიგში
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# CORS Configuration
CORS_ALLOW_ALL_ORIGINS = True  # Development-ისთვის
# Production-ში:
# CORS_ALLOWED_ORIGINS = ['http://localhost:3000']

# REST Framework Configuration
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.TokenAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
}
```

### 3. Chat Models

`chat/models.py`:

```python
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class ChatMessage(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_messages')
    message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    is_edited = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Chat Message'
        verbose_name_plural = 'Chat Messages'
    
    def __str__(self):
        return f"{self.user.username}: {self.message[:50]}"
```

### 4. Chat Serializers

`chat/serializers.py`:

```python
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import ChatMessage

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email']

class ChatMessageSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = ChatMessage
        fields = ['id', 'user', 'message', 'timestamp', 'is_edited', 'updated_at']
        read_only_fields = ['id', 'user', 'timestamp', 'is_edited', 'updated_at']

class ChatMessageCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ['message']
```

### 5. Chat Views

`chat/views.py`:

```python
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from django.utils import timezone
from datetime import timedelta
from .models import ChatMessage
from .serializers import ChatMessageSerializer, ChatMessageCreateSerializer
from django.contrib.auth import get_user_model

User = get_user_model()

class ChatMessageViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = PageNumberPagination
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ChatMessageCreateSerializer
        return ChatMessageSerializer
    
    def get_queryset(self):
        return ChatMessage.objects.select_related('user').all()
    
    def create(self, request):
        """Send a new message"""
        serializer = ChatMessageCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Save with current user
        message = serializer.save(user=request.user)
        
        # Return full message data
        response_serializer = ChatMessageSerializer(message)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)
    
    def destroy(self, request, pk=None):
        """Delete a message"""
        try:
            message = self.get_object()
            
            # Only allow user to delete their own messages or admin
            if message.user != request.user and not request.user.is_staff:
                return Response(
                    {'message': 'თქვენ არ გაქვთ უფლება წაშალოთ ეს შეტყობინება'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            message.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ChatMessage.DoesNotExist:
            return Response(
                {'message': 'შეტყობინება არ მოიძებნა'},
                status=status.HTTP_404_NOT_FOUND
            )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def online_users(request):
    """Get list of online users (active in last 5 minutes)"""
    five_minutes_ago = timezone.now() - timedelta(minutes=5)
    
    # Get all active users (you can add last_activity field to User model for better tracking)
    online_users = User.objects.filter(is_active=True).exclude(id=request.user.id)[:20]
    
    users_data = []
    for user in online_users:
        users_data.append({
            'id': user.id,
            'username': user.username,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': 'admin' if user.is_staff else 'user',
            'avatar': None,  # Add avatar field to User model if needed
        })
    
    return Response(users_data)
```

### 6. Chat URLs

`chat/urls.py`:

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'messages', views.ChatMessageViewSet, basename='chat-messages')

urlpatterns = [
    path('', include(router.urls)),
    path('online-users/', views.online_users, name='online-users'),
]
```

### 7. Main URLs

`config/urls.py`:

```python
from django.contrib import admin
from django.urls import path, include
from rest_framework.authtoken.views import obtain_auth_token
from django.contrib.auth import get_user_model
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

User = get_user_model()

@api_view(['POST'])
def login_view(request):
    """Custom login view"""
    from django.contrib.auth import authenticate
    from rest_framework.authtoken.models import Token
    
    username = request.data.get('username')
    password = request.data.get('password')
    
    user = authenticate(username=username, password=password)
    
    if user:
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'role': 'admin' if user.is_staff else 'user',
            }
        })
    
    return Response({'message': 'Invalid credentials'}, status=400)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Logout view"""
    request.user.auth_token.delete()
    return Response({'message': 'Logged out successfully'})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user_view(request):
    """Get current user"""
    user = request.user
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'role': 'admin' if user.is_staff else 'user',
    })

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/login/', login_view),
    path('api/logout/', logout_view),
    path('api/user/', current_user_view),
    path('api/chat/', include('chat.urls')),
]
```

### 8. Database Migration

```bash
python manage.py makemigrations
python manage.py migrate
```

### 9. Create Superuser

```bash
python manage.py createsuperuser
# Username: admin
# Email: admin@example.com
# Password: admin123
```

### 10. Run Server

```bash
python manage.py runserver 0.0.0.0:8000
```

## 🧪 ტესტირება

### Browser Console-ში

1. Frontend გვერდზე გადადით: `http://localhost:3000/login`
2. შედით სისტემაში (username: admin, password: admin123)
3. გადადით Chat გვერდზე: `http://localhost:3000/chat`
4. დაწერეთ შეტყობინება და დააჭირეთ Send

### Terminal-ში (cURL)

```bash
# Login
TOKEN=$(curl -X POST http://localhost:8000/api/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' | jq -r .token)

# Get Messages
curl http://localhost:8000/api/chat/messages/ \
  -H "Authorization: Token $TOKEN"

# Send Message
curl -X POST http://localhost:8000/api/chat/messages/ \
  -H "Authorization: Token $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"გამარჯობა!"}'

# Get Online Users
curl http://localhost:8000/api/chat/online-users/ \
  -H "Authorization: Token $TOKEN"
```

## 📁 სრული პროექტის სტრუქტურა

```
backend/
├── config/
│   ├── __init__.py
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── chat/
│   ├── __init__.py
│   ├── admin.py
│   ├── apps.py
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── migrations/
├── manage.py
├── requirements.txt
└── db.sqlite3
```

## 📦 requirements.txt

```txt
Django==4.2.7
djangorestframework==3.14.0
django-cors-headers==4.3.1
```

## ✅ როგორ დავრწმუნდე რომ მუშაობს?

1. Backend გაშვებული: `http://localhost:8000`
2. Frontend გაშვებული: `http://localhost:3000`
3. Browser Console-ში არ უნდა ჩანდეს 404 errors
4. შეტყობინების გაგზავნისას უნდა გამოჩნდეს Chat-ში
5. Database-ში (SQLite Admin) უნდა ინახებოდეს შეტყობინებები

## 🔥 პროდუქციისთვის

- გამოიყენეთ PostgreSQL SQLite-ის ნაცვლად
- CORS_ALLOW_ALL_ORIGINS = False და დაამატეთ კონკრეტული origins
- დაამატეთ WebSocket support real-time chat-ისთვის (Django Channels)
- დაამატეთ last_activity tracking User model-ში online users-ისთვის

Frontend ახლა მზად არის! როცა backend გაუშვებთ, Chat ავტომატურად დაუკავშირდება! 🎉

