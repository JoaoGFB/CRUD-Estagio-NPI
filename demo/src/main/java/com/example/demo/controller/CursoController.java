package com.example.demo.controller;

import com.example.demo.model.enums.Curso;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/cursos")
public class CursoController {

    @GetMapping
    public List<String> listarCursos() {
        return Arrays.stream(Curso.values())
                .map(Curso::getNome)
                .toList();
    }
}
