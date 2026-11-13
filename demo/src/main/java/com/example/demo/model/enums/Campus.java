package com.example.demo.model.enums;

public enum Campus {
    IPOLON("IPOLON"),
    SEDE("SEDE"),
    CANADA("CANADA"),
    CLUBE("CLUBE"),
    PALHANO("PALHANO");

    private final String nome;

    Campus(String nome) {
        this.nome = nome;
    }
    public String getNome() {
        return nome;
    }
}
