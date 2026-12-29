
def check_pmegp_eligibility(profile):
    """
    Performs preliminary PMEGP eligibility checks
    for a proposed new enterprise.

    This is an indicative assessment, not an official
    eligibility decision.
    """

    checks = []

    def add_check(requirement, status, explanation):
        checks.append({
            "requirement": requirement,
            "status": status,
            "explanation": explanation
        })

    # 1. Applicant age
    age = profile.get("age")

    if age is None:
        add_check(
            "Minimum applicant age",
            "needs_information",
            "Applicant's age has not been provided."
        )
    elif age >= 18:
        add_check(
            "Minimum applicant age",
            "met",
            "Applicant is at least 18 years old."
        )
    else:
        add_check(
            "Minimum applicant age",
            "not_met",
            "PMEGP requires an individual applicant to be at least 18."
        )

    # 2. Business stage
    business_stage = str(
        profile.get("business_stage", "")
    ).strip().lower()

    if business_stage == "new":
        add_check(
            "New enterprise requirement",
            "met",
            "The applicant has identified the project as a new enterprise."
        )
    elif business_stage == "existing":
        add_check(
            "New enterprise requirement",
            "not_met",
            "The new-enterprise route does not apply to an existing business. Check the separate upgradation route."
        )
    else:
        add_check(
            "Business stage",
            "needs_information",
            "Please specify whether this is a new or existing enterprise."
        )

    # 3. Capital expenditure
    capital_expenditure = profile.get("has_capital_expenditure")

    if capital_expenditure is True:
        add_check(
            "Capital expenditure",
            "met",
            "The project includes capital expenditure."
        )
    elif capital_expenditure is False:
        add_check(
            "Capital expenditure",
            "not_met",
            "Projects without capital expenditure are not eligible under the referenced PMEGP conditions."
        )
    else:
        add_check(
            "Capital expenditure",
            "needs_information",
            "Please confirm whether the project includes capital expenditure."
        )

    # 4. Previous government subsidy
    previous_subsidy = profile.get("received_government_subsidy")

    if previous_subsidy is False:
        add_check(
            "Previous government subsidy",
            "met",
            "The applicant reports that the unit has not received another government subsidy."
        )
    elif previous_subsidy is True:
        add_check(
            "Previous government subsidy",
            "not_met",
            "A unit already receiving government subsidy under another such scheme may be excluded from the new-unit route. Verify the exact scheme and circumstances."
        )
    else:
        add_check(
            "Previous government subsidy",
            "needs_information",
            "Please provide details of any previous government subsidy."
        )

    # 5. Education requirement
    project_cost = profile.get("project_cost")
    business_type = str(
        profile.get("business_type", "")
    ).strip().lower()
    education_level = profile.get("education_level")

    education_threshold = None

    if business_type == "manufacturing":
        education_threshold = 1000000
    elif business_type in ("service", "business"):
        education_threshold = 500000

    if education_threshold is None:
        add_check(
            "Minimum education requirement",
            "needs_information",
            "Please provide a valid project type: manufacturing or service/business."
        )
    elif project_cost is None:
        add_check(
            "Minimum education requirement",
            "needs_information",
            "Project cost is missing, so the education requirement cannot be checked."
        )
    elif project_cost <= education_threshold:
        add_check(
            "Minimum education requirement",
            "met",
            "The project cost does not exceed the threshold that triggers the VIII standard education requirement."
        )
    elif education_level is None:
        add_check(
            "Minimum education requirement",
            "needs_information",
            "The project exceeds the relevant threshold. Please provide the applicant's education level."
        )
    elif education_level >= 8:
        add_check(
            "Minimum education requirement",
            "met",
            "Applicant has completed at least VIII standard."
        )
    else:
        add_check(
            "Minimum education requirement",
            "not_met",
            "Applicant has not completed VIII standard, which is required above the applicable project-cost threshold."
        )

    # 6. Family member condition
    family_benefit = profile.get("family_member_received_pmegp")

    if family_benefit is False:
        add_check(
            "One beneficiary per family",
            "met",
            "No other family member is reported to have received new-enterprise PMEGP assistance."
        )
    elif family_benefit is True:
        add_check(
            "One beneficiary per family",
            "not_met",
            "Another family member is reported to have received new-enterprise PMEGP assistance."
        )
    else:
        add_check(
            "One beneficiary per family",
            "needs_information",
            "Please confirm whether another eligible family member has received new-enterprise PMEGP assistance."
        )

    # 7. Udyam registration
    udyam_registered = profile.get("udyam_registered")

    if udyam_registered is True:
        add_check(
            "Udyam registration",
            "met",
            "The business reports having Udyam registration."
        )
    elif udyam_registered is False:
        add_check(
            "Udyam registration",
            "pending",
            "New units must register on Udyam before physical verification and adjustment of margin money. This is a pending requirement, not necessarily immediate ineligibility."
        )
    else:
        add_check(
            "Udyam registration",
            "needs_information",
            "Udyam registration status has not been provided."
        )

    # Overall assessment
    statuses = [item["status"] for item in checks]

    if "not_met" in statuses:
        overall_status = "requirements_not_met"
    elif "needs_information" in statuses:
        overall_status = "insufficient_information"
    elif "pending" in statuses:
        overall_status = "potentially_eligible_pending_requirements"
    else:
        overall_status = "preliminary_requirements_met"

    return {
        "scheme": "PMEGP",
        "route": "new_enterprise",
        "overall_status": overall_status,
        "checks": checks,
        "disclaimer": (
            "This is a preliminary assessment based on the "
            "information provided and the scheme conditions "
            "encoded in FinSight. It is not official eligibility "
            "confirmation or a loan approval."
        )
    }
