package com.yatrasetu.controller;

import com.yatrasetu.dto.PlannerDtos.*;
import com.yatrasetu.security.YatraUserPrincipal;
import com.yatrasetu.service.PlannerAndChecklistService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Personalized Planner & Personal Checklist")
public class PlannerAndChecklistController {

    private final PlannerAndChecklistService plannerService;

    public PlannerAndChecklistController(PlannerAndChecklistService plannerService) {
        this.plannerService = plannerService;
    }

    @PostMapping("/plans/preview")
    public GeneratedPlanGuidance previewPlan(@Valid @RequestBody PlanInputRequest req) {
        return plannerService.previewPlan(req);
    }

    @GetMapping("/plans")
    public List<UserPlanDto> listPlans() {
        return plannerService.listPlans(YatraUserPrincipal.requireCurrent().id());
    }

    @PostMapping("/plans")
    @ResponseStatus(HttpStatus.CREATED)
    public UserPlanDto createPlan(@Valid @RequestBody PlanInputRequest req) {
        return plannerService.createPlan(YatraUserPrincipal.requireCurrent().id(), req);
    }

    @PutMapping("/plans/{planId}")
    public UserPlanDto updatePlan(@PathVariable Long planId, @Valid @RequestBody PlanInputRequest req) {
        return plannerService.updatePlan(YatraUserPrincipal.requireCurrent().id(), planId, req);
    }

    @DeleteMapping("/plans/{planId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePlan(@PathVariable Long planId) {
        plannerService.deletePlan(YatraUserPrincipal.requireCurrent().id(), planId);
    }

    @GetMapping("/checklist")
    public List<ChecklistItemDto> listChecklist() {
        return plannerService.listChecklist(YatraUserPrincipal.requireCurrent().id());
    }

    @PostMapping("/checklist/starter-template")
    public List<ChecklistItemDto> loadStarterChecklist() {
        return plannerService.seedStarterChecklistForUser(YatraUserPrincipal.requireCurrent().id());
    }

    @PostMapping("/checklist")
    @ResponseStatus(HttpStatus.CREATED)
    public ChecklistItemDto createChecklistItem(@Valid @RequestBody UpsertChecklistItemRequest req) {
        return plannerService.addChecklistItem(YatraUserPrincipal.requireCurrent().id(), req);
    }

    @PutMapping("/checklist/{itemId}")
    public ChecklistItemDto updateChecklistItem(
            @PathVariable Long itemId,
            @Valid @RequestBody UpsertChecklistItemRequest req) {
        return plannerService.updateChecklistItem(YatraUserPrincipal.requireCurrent().id(), itemId, req);
    }

    @DeleteMapping("/checklist/{itemId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteChecklistItem(@PathVariable Long itemId) {
        plannerService.deleteChecklistItem(YatraUserPrincipal.requireCurrent().id(), itemId);
    }
}
