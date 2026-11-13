package com.example.demo.model.enums;

public enum Curso {
    CIENCIA_DA_COMPUTACAO("Ciência da Computação"),
    CINEMA("Cinema"),
    LETRAS("Letras"),
    DIREITO("Direito"),
    ENGENHARIA_CIVIL("Engenharia Civil");

    private final String nome;

    Curso(String nome) {
        this.nome = nome;
    }
    public String getNome() {
        return nome;
    }
}