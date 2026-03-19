from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.contrib.auth import authenticate
from .models import User, Book, Transaction, Fine, Reservation, ActivityLog
from .serializers import UserSerializer, BookSerializer, TransactionSerializer, FineSerializer, ReservationSerializer, ActivityLogSerializer
import datetime

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer

    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def login(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(username=username, password=password)
        if user:
            if user.status == 'blocked':
                return Response({'message': 'Account blocked'}, status=status.HTTP_403_FORBIDDEN)
            serializer = UserSerializer(user)
            return Response({
                'user': serializer.data,
                'token': 'dummy-token-for-now' # In production, use JWT
            })
        return Response({'message': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.all()
    serializer_class = BookSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'author', 'isbn']

class TransactionViewSet(viewsets.ModelViewSet):
    queryset = Transaction.objects.all()
    serializer_class = TransactionSerializer

    @action(detail=False, methods=['post'])
    def issue_book(self, request):
        book_id = request.data.get('book_id')
        user_id = request.data.get('user_id')
        due_date = request.data.get('due_date')
        
        book = Book.objects.get(id=book_id)
        user = User.objects.get(id=user_id)
        
        if book.available > 0:
            transaction = Transaction.objects.create(
                book=book,
                user=user,
                due_date=due_date,
                status='issued'
            )
            book.available -= 1
            book.save()
            return Response(TransactionSerializer(transaction).data)
        return Response({'message': 'No stock'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def return_book(self, request, pk=None):
        transaction = self.get_object()
        if transaction.status == 'returned':
            return Response({'message': 'Already returned'}, status=status.HTTP_400_BAD_REQUEST)
        
        today = datetime.date.today()
        transaction.return_date = today
        transaction.status = 'returned'
        
        # Fine calculation
        if today > transaction.due_date:
            days_late = (today - transaction.due_date).days
            transaction.fine = days_late * 10
            Fine.objects.create(
                user=transaction.user,
                amount=transaction.fine,
                reason=f"Late return: {transaction.book.title}",
                status='unpaid'
            )
        
        transaction.save()
        book = transaction.book
        book.available += 1
        book.save()
        return Response(TransactionSerializer(transaction).data)
