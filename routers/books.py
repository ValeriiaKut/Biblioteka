# routers/books.py
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Book
from schemas import BookCreate, BookUpdate, BookOut

router = APIRouter(prefix="/books", tags=["books"])

@router.post("/", response_model=BookOut, status_code=201)
def create_book(book: BookCreate, db: Session = Depends(get_db)):
    new_book = Book(**book.model_dump())
    db.add(new_book)
    db.commit()
    db.refresh(new_book)
    return new_book


@router.get("/")
def list_books(
        author: Optional[str] = Query(None),
        genre: Optional[str] = Query(None),
        available: Optional[bool] = Query(None),
        search: Optional[str] = Query(None),
        page: int = Query(1, ge=1),
        limit: int = Query(5, ge=1, le=100),  # Змінив на 5, щоб легше тестувати пагінацію
        db: Session = Depends(get_db),
):
    q = db.query(Book)

    if author:
        q = q.filter(Book.author.ilike(f"%{author}%"))
    if genre:
        q = q.filter(Book.genre.ilike(f"%{genre}%"))
    if available is not None:
        q = q.filter(Book.available == available)
    if search:
        pattern = f"%{search}%"
        q = q.filter(Book.title.ilike(pattern) | Book.author.ilike(pattern))

    # 1. Рахуємо кількість усіх знайдених книг ДО того, як обріжемо сторінку
    total_count = q.count()

    # 2. Робим пагінацію
    offset = (page - 1) * limit
    items = q.offset(offset).limit(limit).all()

    # 3. Рахуємо загальну кількість сторінок
    total_pages = (total_count + limit - 1) // limit if total_count > 0 else 1

    # 4. Повертаємо об'єкт (структуру), яку чекає твій app.js
    return {
        "total": total_count,
        "pages": total_pages,
        "page": page,
        "items": [BookOut.model_validate(b) for b in items],
    }
@router.get("/{book_id}", response_model=BookOut)
def get_book(book_id: int, db: Session = Depends(get_db)):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(404, f"Książka #{book_id} nie istnieje")
    return book

@router.patch("/{book_id}", response_model=BookOut)
def update_book(book_id: int, data: BookUpdate, db: Session = Depends(get_db)):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(404, "Nie znaleziono książki")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(book, field, value)
    db.commit()
    db.refresh(book)
    return book

@router.delete("/{book_id}", status_code=204)
def delete_book(book_id: int, db: Session = Depends(get_db)):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(404, "Nie znaleziono książki")
    db.delete(book)
    db.commit()