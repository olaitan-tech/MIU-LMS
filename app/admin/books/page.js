"use client";

import { useEffect, useState } from "react";
import { db } from "@/config/firebase";
import { collection, onSnapshot, addDoc, deleteDoc, doc } from "firebase/firestore";
import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, TextField } from "@mui/material";
import toast from "react-hot-toast";

export default function AdminBooksPage() {
  const [books, setBooks] = useState([]);
  const [newBook, setNewBook] = useState({
    title: "",
    author: "",
    copies: 1
  });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "books"), (snap) => {
      setBooks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const addBook = async () => {
    if (!newBook.title) return toast.error("Enter book title");

    await addDoc(collection(db, "books"), {
      title: newBook.title,
      author: newBook.author,
      availableCopies: Number(newBook.copies)
    });

    toast.success("Book added");
    setNewBook({ title: "", author: "", copies: 1 });
  };

  const deleteBook = async (id) => {
    await deleteDoc(doc(db, "books", id));
    toast.success("Book deleted");
  };

  return (
    <div className="p-6">

      <h1 className="text-3xl mb-6 text-white">Manage Books</h1>
      <div className="flex flex-wrap gap-4 mb-6 items-center">
        <TextField
          label="Title"
          value={newBook.title}
          onChange={(e)=>setNewBook({...newBook, title:e.target.value})}
          sx={{
            input: { color: "white" },
            label: { color: "gray" },
            "& .MuiOutlinedInput-root": {
              "& fieldset": { borderColor: "gray" },
              "&:hover fieldset": { borderColor: "white" }
            }
          }}
        />

        <TextField
          label="Author"
          value={newBook.author}
          onChange={(e)=>setNewBook({...newBook, author:e.target.value})}
          sx={{
            input: { color: "white" },
            label: { color: "gray" },
            "& .MuiOutlinedInput-root": {
              "& fieldset": { borderColor: "gray" },
              "&:hover fieldset": { borderColor: "white" }
            }
          }} />

        <TextField
          label="Copies"
          type="number"
          value={newBook.copies}
          onChange={(e)=>setNewBook({...newBook, copies:e.target.value})}
          sx={{
            width: "100px",
            input: { color: "white" },
            label: { color: "gray" },
            "& .MuiOutlinedInput-root": {
              "& fieldset": { borderColor: "gray" }
            }
          }} />

        <Button
          variant="contained"
          onClick={addBook}
          sx={{
            height: "56px",
            px: 4,   
            minWidth: "120px"
          }}> Add Book
        </Button>

      </div>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell>
              <TableCell>Author</TableCell>
              <TableCell>Available</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {books.map(book => (
              <TableRow key={book.id}>
                <TableCell>{book.title}</TableCell>
                <TableCell>{book.author}</TableCell>
                <TableCell>{book.availableCopies}</TableCell>
                <TableCell>
                  <Button color="error" onClick={()=>deleteBook(book.id)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>

        </Table>
      </TableContainer>
    </div>
  );
}