package com.yatrasetu;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.yatrasetu.domain.enums.DomainEnums.ChecklistCategory;
import com.yatrasetu.domain.enums.DomainEnums.TravelMode;
import com.yatrasetu.dto.PlannerDtos.PlanInputRequest;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.ChecklistItemRepository;
import com.yatrasetu.repository.FacilityRepository;
import com.yatrasetu.repository.UserPlanRepository;
import com.yatrasetu.security.TokenHashUtil;
import com.yatrasetu.service.AuditAndAnalyticsService;
import com.yatrasetu.service.PlannerAndChecklistService;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

class PlannerRuleEngineUnitTest {

    private PlannerAndChecklistService service;

    @BeforeEach
    void setUp() {
        ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule());
        service = new PlannerAndChecklistService(
                Mockito.mock(UserPlanRepository.class),
                Mockito.mock(ChecklistItemRepository.class),
                Mockito.mock(FacilityRepository.class),
                Mockito.mock(AuditAndAnalyticsService.class),
                mapper
        );
    }

    @Test
    void generatesTailoredChecklistForFamilyWithEldersAndChildren() {
        PlanInputRequest req = new PlanInputRequest(
                "Family Simhastha Preparation",
                null,
                "Ramkund Panchavati, Nashik",
                LocalDate.of(2027, 8, 10),
                LocalDate.of(2027, 8, 13),
                TravelMode.FAMILY,
                5,
                true,
                true,
                "mr",
                "Dharamshala near Panchavati",
                "Train to Nashik Road",
                "Morning visit preferred",
                false
        );

        var guidance = service.previewPlan(req);
        assertThat(guidance.durationDays()).isEqualTo(4);
        assertThat(guidance.suggestedItems()).hasSizeGreaterThanOrEqualTo(9);
        assertThat(guidance.suggestedItems())
                .extracting(i -> i.category())
                .contains(
                        ChecklistCategory.DOCUMENTS,
                        ChecklistCategory.MEDICINES,
                        ChecklistCategory.CLOTHING,
                        ChecklistCategory.TRANSPORT,
                        ChecklistCategory.ACCOMMODATION,
                        ChecklistCategory.COMMUNICATION,
                        ChecklistCategory.MEETING_ARRANGEMENTS
                );
    }

    @Test
    void rejectsDepartureBeforeArrivalDate() {
        PlanInputRequest invalid = new PlanInputRequest(
                "Invalid Dates",
                null,
                "Trimbakeshwar",
                LocalDate.of(2027, 8, 15),
                LocalDate.of(2027, 8, 12),
                TravelMode.INDIVIDUAL,
                1,
                false,
                false,
                "en",
                null,
                null,
                null,
                false
        );

        assertThatThrownBy(() -> service.previewPlan(invalid))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Departure date cannot be earlier");
    }

    @Test
    void generatesNonSequentialHighEntropyInviteCodes() {
        Set<String> generated = new HashSet<>();
        for (int i = 0; i < 50; i++) {
            String code = TokenHashUtil.generateSecureInviteCode();
            assertThat(code).matches("YS[2-9A-HJ-NP-Z]{2}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}");
            generated.add(code);
        }
        assertThat(generated).hasSize(50);
    }
}
