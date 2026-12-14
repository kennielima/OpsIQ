
data "aws_vpc" "default" {
  default = true
}
// find the VPC in my account where default is true.

resource "aws_security_group" "alb" {
  name        = "opsiq-alb-sg"
  description = "OpsIq ALB: HTTP/HTTPS from internet"
  vpc_id      = data.aws_vpc.default.id
}
# create a security group called opsiq-alb-sg inside that VPC

resource "aws_vpc_security_group_ingress_rule" "alb_http" {
  security_group_id = aws_security_group.alb.id
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 80
  to_port           = 80
  ip_protocol       = "tcp"
  tags              = { Name = "alb-http-in" }
  description       = "ALB unencrypted HTTP requests in from internet"
}

resource "aws_vpc_security_group_ingress_rule" "alb_https" {
  security_group_id = aws_security_group.alb.id
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 443
  to_port           = 443
  ip_protocol       = "tcp"
  tags              = { Name = "alb-https-in" }
  description       = "ALB encrypted HTTPS requests in from internet"
}

resource "aws_vpc_security_group_egress_rule" "alb_all_out" {
  security_group_id = aws_security_group.alb.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
  tags              = { Name = "alb-all-out" }
  description       = "ALB all requests out to internet"
}

resource "aws_security_group" "task" {
  name        = "opsiq-task-sg"
  vpc_id      = data.aws_vpc.default.id
  description = "OpsIq app tasks: 8080 from ALB"
}

resource "aws_vpc_security_group_ingress_rule" "task_http" {
  security_group_id            = aws_security_group.task.id
  referenced_security_group_id = aws_security_group.alb.id
  from_port                    = 8080
  to_port                      = 8080
  ip_protocol                  = "tcp"
  tags                         = { Name = "task-http-in" }
  description                  = "Task SG: takes in requests from ALB"
}

resource "aws_vpc_security_group_egress_rule" "task_all_out" {
  security_group_id = aws_security_group.task.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
  tags              = { Name = "task-all-out" }
  description       = "Task SG: all requests out to the internet"
}

resource "aws_security_group" "rds" {
  name        = "opsiq-rds-sg"
  vpc_id      = data.aws_vpc.default.id
  description = "RDS Security Group from task"
}

resource "aws_vpc_security_group_ingress_rule" "rds" {
  security_group_id            = aws_security_group.rds.id
  referenced_security_group_id = aws_security_group.task.id
  from_port                    = 5432
  to_port                      = 5432
  ip_protocol                  = "tcp"
  tags                         = { Name = "rds-db-in" }
  description                  = "OpsIq Postgres: 5432 from app tasks"
}