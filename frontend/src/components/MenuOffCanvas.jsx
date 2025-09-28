import React, { useState, useContext } from "react";
import { Button, Offcanvas, Nav } from "react-bootstrap";
import { AuthContext } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";

export default function MenuOffcanvas() {
  const [show, setShow] = useState(false);
  const { token, user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleClose = () => setShow(false);
  const handleShow = () => setShow(true);
  const goTo = (path) => {
    navigate(path);
    handleClose();
  };

  return (
    <>
      {/* Dugme koje otvara meni */}
      <Button variant="primary" onClick={handleShow} className="m-2">
        Menu
      </Button>

      {/* Offcanvas panel */}
      <Offcanvas show={show} onHide={handleClose} backdrop={true} placement="start">
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>
            {token ? `Zdravo, ${user.username}` : "Dobrodošli"}
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <Nav className="flex-column">
            {!token && (
              <>
                <Nav.Link onClick={() => goTo("/login")}>Prijava</Nav.Link>
                <Nav.Link onClick={() => goTo("/register")}>Registracija</Nav.Link>
              </>
            )}

            {token && (
              <>
                {/* Svi ulogovani vide profil */}
                <Nav.Link onClick={() => goTo("/profile")}>Profil</Nav.Link>

                {/* Dashboard prema roli */}
                {user.role === "admin" && (
                  <>
                    <Nav.Link onClick={() => goTo("/dashboard/admin")}>Admin Dashboard</Nav.Link>
                    <Nav.Link onClick={() => goTo("/admin/users")}>Upravljanje korisnicima</Nav.Link>
                  </>
                )}
                {user.role === "teacher" && (
                  <>
                    <Nav.Link onClick={() => goTo("/dashboard/teacher")}>Nastavnički Dashboard</Nav.Link>
                    <Nav.Link onClick={() => goTo("/courses")}>Moji kursevi</Nav.Link>
                  </>
                )}
                {user.role === "student" && (
                  <>
                    <Nav.Link onClick={() => goTo("/dashboard/student")}>Studentski Dashboard</Nav.Link>
                    <Nav.Link onClick={() => goTo("/tests")}>Moji testovi</Nav.Link>
                  </>
                )}

                <Nav.Link onClick={() => { logout(); handleClose(); }}>
                  Odjava
                </Nav.Link>
              </>
            )}
          </Nav>
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
}
