package com.example.demo.repository;

import com.example.demo.model.PeriodoLetivo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PeriodoLetivoRepository extends JpaRepository<PeriodoLetivo, Long> {
    List<PeriodoLetivo> findByAtivoFalse();
    List<PeriodoLetivo> findByAtivoTrue();
}