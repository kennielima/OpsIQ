resource "aws_s3_bucket" "docs" {
  bucket        = "opsiqdocs-s3-bucket"
  tags          = { Name = "opsiq-docs" }
  force_destroy = true
}