package com.example.demo.controller;

import com.example.demo.dto.UsuarioRequestDTO;
import com.example.demo.dto.UsuarioResponseDTO;
import com.example.demo.service.UsuarioService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.demo.model.enums.Curso;
import java.util.Arrays;
import java.util.stream.Collectors;
import java.util.List;
import com.example.demo.model.enums.Campus;
import java.util.Arrays;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/usuarios")
@CrossOrigin(origins = "http://localhost:5173")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @PostMapping
    public ResponseEntity<UsuarioResponseDTO> criar(@RequestBody UsuarioRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.criar(dto));
    }

    @GetMapping
    public ResponseEntity<List<UsuarioResponseDTO>> listar() {
        return ResponseEntity.ok(usuarioService.listarTodos());
    }

    @GetMapping("/cursos")
    public ResponseEntity<List<String>> listarCursos() {
        List<String> cursos = Arrays.stream(Curso.values())
                .map(Curso::getNome)
                .collect(Collectors.toList());

        return ResponseEntity.ok(cursos);
    }

    @GetMapping("/campi")
    public ResponseEntity<List<String>> listarCampi() {
        List<String> campi = Arrays.stream(Campus.values())
                .map(Campus::getNome)
                .collect(Collectors.toList());

        return ResponseEntity.ok(campi);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        usuarioService.deletar(id);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleErros(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(ex.getMessage());
    }

    @PutMapping("/{id}/senha")
    public ResponseEntity<String> trocarSenha(@PathVariable Long id, @RequestBody com.example.demo.dto.TrocarSenhaDTO dto) {
        usuarioService.trocarSenha(id, dto);
        return ResponseEntity.ok("Palavra-passe alterada com sucesso.");
    }
}