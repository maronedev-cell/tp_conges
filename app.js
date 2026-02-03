const express = require('express');
const mysql = require('mysql2'); // Corrigé : 'mysql' au lieu de 'mysqli' pour correspondre à votre usage plus bas
const app = express(); // AJOUTÉ : Initialisation de l'application express

app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');

// Configuration de la connexion MySQL
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'gestion_conges'
});

// Connexion à la base de données
db.connect((err) => {
    if (err) {
        console.error('Erreur de connexion : ' + err.stack);
        return;
    }
    console.log('Connecté à la base de données MySQL.');
});

// GET /conges
app.get('/conges', (req, res) => {
    db.query('SELECT * FROM demandes_conges', (err, results) => {
        if (err) throw err;
        res.render('demandes', { demandes: results }); // Corrigé : passer 'results' au lieu d'un tableau vide
    });
});

// GET /conges/new
app.get('/conges/new', (req, res) => {
    res.render('form', { demande: null, errors: [] });
});

// POST /conges
app.post('/conges', (req, res) => {
    const { employee_code, employee_name, start_date, end_date, motif } = req.body;
    let errors = [];
    if (new Date(start_date) > new Date(end_date)) {
        errors.push("La date de début ne peut pas être après la date de fin.");
        return res.render('form', { demande: req.body, errors });
    }
    const sql = `INSERT INTO demandes_conges 
                (employee_code, employee_name, start_date, end_date, motif, status) 
                VALUES (?, ?, ?, ?, ?, 'En attente')`;

    const values = [employee_code, employee_name, start_date, end_date, motif];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error("Erreur lors de l'insertion :", err);
            errors.push("Une erreur est survenue lors de l'enregistrement.");
            return res.render('form', { demande: req.body, errors });
        }
        console.log("Demande de congé insérée avec l'ID:", result.insertId);
        res.redirect('/conges');
    });
});

// GET /conges/:id/edit
app.get('/conges/:id/edit', (req, res) => {
    const id = req.params.id;
    const sql = 'SELECT * FROM demandes_conges WHERE id = ?';
    
    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).send("Erreur serveur");
        }
        if (results.length === 0) {
            return res.redirect('/conges');
        }
        const demande = results[0];
        if (demande.status !== 'En attente') {
            return res.redirect('/conges');
        }
        res.render('form', { demande: demande, errors: [] }); // Corrigé : passer 'demande'
    });
});

// POST /conges/:id
app.post('/conges/:id', (req, res) => {
    const id = req.params.id;
    const { employee_code, employee_name, start_date, end_date, motif } = req.body;

    const checkSql = 'SELECT status FROM demandes_conges WHERE id = ?';
    db.query(checkSql, [id], (err, results) => {
        if (err) throw err;

        if (results.length === 0 || results[0].status !== 'En attente') {
            return res.redirect('/conges');
        }
        if (new Date(start_date) > new Date(end_date)) {
            return res.render('form', { 
                demande: { id, ...req.body }, 
                errors: ["La date de début doit être avant la date de fin."] 
            });
        }

        const updateSql = `UPDATE demandes_conges 
                          SET employee_code = ?, employee_name = ?, start_date = ?, end_date = ?, motif = ? 
                          WHERE id = ? AND status = 'En attente'`;

        db.query(updateSql, [employee_code, employee_name, start_date, end_date, motif, id], (err, result) => {
            if (err) throw err;
            res.redirect('/conges');
        });
    });
});

// POST /conges/:id/delete
app.post('/conges/:id/delete', (req, res) => {
    const id = req.params.id;
    db.query('DELETE FROM demandes_conges WHERE id = ?', [id], (err) => {
        if (err) throw err;
        res.redirect('/conges');
    });
});

app.listen(3000, () => {
    console.log('Serveur démarré sur : http://localhost:3000');
});